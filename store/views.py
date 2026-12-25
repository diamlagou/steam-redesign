import json

from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from django.db.models import ExpressionWrapper, F, IntegerField, Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.dateparse import parse_datetime
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_POST

from .forms import RefundForm
from .models import Feedback, Game, Library, RefundRequest, Tag, UIEvent

PLAYER_CHOICES = [
    ("solo", "單人可玩"),
    ("2", "可 2 人一起玩"),
    ("4plus", "可 4 人以上"),
]

PRICE_CHOICES = [
    ("free", "免費"),
    ("u500", "NT$500 以下"),
    ("500to1000", "NT$500～1,000"),
]


def filter_preview_data(games):
    return [
        {
            "zh": game.supports_zh_tw,
            "tags": [tag.id for tag in game.tags.all()],
            "min": game.min_players,
            "max": game.max_players,
            "final": game.final_price,
            "sale": game.discount > 0,
        }
        for game in games
    ]


def index(request):
    sale_games = Game.objects.filter(discount__gt=0).prefetch_related("tags")
    context = {
        "sale_games": sale_games,
        "preview_games": filter_preview_data(Game.objects.prefetch_related("tags")),
        "total_games": Game.objects.count(),
        "all_tags": Tag.objects.all(),
        "price_choices": PRICE_CHOICES,
    }
    return render(request, "store/index.html", context)


def remove_param_url(request, key, value=None):
    params = request.GET.copy()
    if value is None:
        params.pop(key, None)
    else:
        params.setlist(key, [v for v in params.getlist(key) if v != value])
    query = params.urlencode()
    return f"{reverse('search')}?{query}" if query else reverse("search")


def search(request):
    games = Game.objects.annotate(
        final=ExpressionWrapper(
            F("price") * (100 - F("discount")) / 100,
            output_field=IntegerField(),
        )
    ).prefetch_related("tags")

    q = request.GET.get("q", "").strip()
    zh = request.GET.get("zh") == "1"
    tag_ids = [t for t in request.GET.getlist("tag") if t.isdigit()]
    players = request.GET.get("players", "")
    price = request.GET.get("price", "")
    sale = request.GET.get("sale") == "1"

    applied = []

    if q:
        games = games.filter(Q(name__icontains=q) | Q(description__icontains=q))
        applied.append((f"關鍵字：{q}", remove_param_url(request, "q")))

    preview_games = filter_preview_data(games)

    if zh:
        games = games.filter(supports_zh_tw=True)
        applied.append(("繁體中文", remove_param_url(request, "zh")))

    selected_tags = Tag.objects.filter(id__in=tag_ids)
    for tag in selected_tags:
        games = games.filter(tags=tag)
        applied.append((tag.name, remove_param_url(request, "tag", str(tag.id))))

    if players == "solo":
        games = games.filter(min_players__lte=1)
    elif players == "2":
        games = games.filter(min_players__lte=2, max_players__gte=2)
    elif players == "4plus":
        games = games.filter(max_players__gte=4)
    if players in dict(PLAYER_CHOICES):
        applied.append((dict(PLAYER_CHOICES)[players], remove_param_url(request, "players")))

    if price == "free":
        games = games.filter(final=0)
    elif price == "u500":
        games = games.filter(final__lte=500)
    elif price == "500to1000":
        games = games.filter(final__gte=500, final__lte=1000)
    if price in dict(PRICE_CHOICES):
        applied.append((dict(PRICE_CHOICES)[price], remove_param_url(request, "price")))

    if sale:
        games = games.filter(discount__gt=0)
        applied.append(("只看特價", remove_param_url(request, "sale")))

    games = games.distinct()

    context = {
        "games": games,
        "preview_games": preview_games,
        "result_count": games.count(),
        "total_games": Game.objects.count(),
        "applied": applied,
        "q": q,
        "zh": zh,
        "all_tags": Tag.objects.all(),
        "selected_tags": [int(t) for t in tag_ids],
        "players": players,
        "price": price,
        "sale": sale,
        "player_choices": PLAYER_CHOICES,
        "price_choices": PRICE_CHOICES,
    }
    return render(request, "store/search.html", context)


def game_detail(request, pk):
    game = get_object_or_404(Game.objects.prefetch_related("tags", "editions"), pk=pk)
    owned = False
    if request.user.is_authenticated:
        owned = (
            Library.objects.filter(user=request.user, game=game)
            .exclude(refund_requests__status="approved")
            .exists()
        )
    return render(request, "store/game.html", {"game": game, "owned": owned})


@login_required
@require_POST
def add_to_library(request, pk):
    game = get_object_or_404(Game, pk=pk)
    item, created = Library.objects.get_or_create(user=request.user, game=game)
    if not created and item.refund_requests.filter(status="approved").exists():
        messages.info(request, f"「{game.name}」已經退款，無法再次加入收藏庫。")
        return redirect("game_detail", pk=game.pk)
    if created:
        messages.success(request, f"已將「{game.name}」加入收藏庫。")
    else:
        messages.info(request, f"「{game.name}」已經在你的收藏庫裡。")
    return redirect("library")


@login_required
def library(request):
    items = (
        Library.objects.filter(user=request.user)
        .exclude(refund_requests__status="approved")
        .select_related("game")
    )
    return render(request, "store/library.html", {"items": items})


def signup(request):
    if request.user.is_authenticated:
        return redirect("index")

    if request.method == "POST":
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, f"註冊成功，歡迎 {user.username}！")
            return redirect("index")
    else:
        form = UserCreationForm()

    return render(request, "store/signup.html", {"form": form})


def username_check(request):
    username = request.GET.get("username", "").strip()[:150]
    if not username:
        return JsonResponse({"available": False})
    exists = User.objects.filter(username__iexact=username).exists()
    return JsonResponse({"available": not exists})


@login_required
def refund_request(request, pk):
    item = get_object_or_404(Library.objects.select_related("game"), pk=pk, user=request.user)

    if request.method == "POST" and not item.is_refund_eligible:
        messages.error(request, "這款遊戲目前不符合退款資格，無法送出申請。")
        return redirect("refund_request", pk=item.pk)

    form = RefundForm(request.POST or None)
    step = request.POST.get("step")

    if request.method == "POST" and step in ("confirm", "submit") and form.is_valid():
        if step == "submit":
            refund = form.save(commit=False)
            refund.library_item = item
            refund.save()
            return redirect("refund_done", pk=refund.pk)

        return render(request, "store/refund_confirm.html", {"item": item, "form": form, "data": form.cleaned_data})

    return render(request, "store/refund.html", {"item": item, "form": form})


@login_required
def refund_done(request, pk):
    refund = get_object_or_404(
        RefundRequest.objects.select_related("library_item__game"),
        pk=pk,
        library_item__user=request.user,
    )
    return render(request, "store/refund_done.html", {"refund": refund})


PAGE_IDS = {
    "home", "search", "game", "library", "refund", "refund_confirm",
    "refund_done", "login", "signup",
}

EVENT_TYPES = {
    "page_view", "page_duration", "nav_click", "button_click",
    "search", "filter_change", "form_invalid", "feedback_submit",
    "minigame_start", "minigame_end", "pc_check",
}

EVENT_REQUIRED = ["event_id", "session_id", "seq", "event_type", "page_id", "occurred_at"]

EVENT_DATA_FIELDS = {
    "result_count", "keyword_length", "filter_count", "zh", "tag_count",
    "players", "price", "sale", "game_id", "visible_ms", "reason",
    "logged_in", "rating", "field", "score", "mode", "result",
    "gpu_level", "pass_count", "warn_count", "unknown_count",
}

MAX_BODY_BYTES = 8192


def json_error(message, status=400):
    return JsonResponse({"success": False, "message": message}, status=status)


def read_json(request):
    if len(request.body) > MAX_BODY_BYTES:
        return None, json_error("資料太大", 413)
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, json_error("JSON 格式錯誤")
    if not isinstance(data, dict):
        return None, json_error("資料格式錯誤")
    return data, None


def clean_text(value, max_length):
    if value is None:
        return ""
    return str(value)[:max_length]


def clean_event_data(raw):
    if not isinstance(raw, dict):
        return {}
    cleaned = {}
    for key, value in raw.items():
        if key not in EVENT_DATA_FIELDS:
            continue
        if isinstance(value, bool) or isinstance(value, (int, float)):
            cleaned[key] = value
        elif isinstance(value, str):
            cleaned[key] = value[:50]
    return cleaned


@require_POST
@csrf_protect
def receive_event(request):
    data, error = read_json(request)
    if error:
        return error

    missing = [field for field in EVENT_REQUIRED if data.get(field) in (None, "")]
    if missing:
        return json_error("缺少必要欄位：" + "、".join(missing))

    if data["event_type"] not in EVENT_TYPES:
        return json_error("事件類型錯誤")
    if data["page_id"] not in PAGE_IDS:
        return json_error("頁面識別碼錯誤")

    try:
        seq = int(data["seq"])
    except (TypeError, ValueError):
        return json_error("seq 必須是數字")
    if seq < 0:
        return json_error("seq 必須是數字")

    occurred_at = parse_datetime(str(data["occurred_at"]))
    if occurred_at is None:
        return json_error("occurred_at 時間格式錯誤")

    record, created = UIEvent.objects.get_or_create(
        event_id=clean_text(data["event_id"], 64),
        defaults={
            "session_id": clean_text(data["session_id"], 64),
            "seq": seq,
            "event_type": data["event_type"],
            "page_id": data["page_id"],
            "target_id": clean_text(data.get("target_id"), 50),
            "occurred_at": occurred_at,
            "ui_version": clean_text(data.get("ui_version"), 20),
            "test_phase": clean_text(data.get("test_phase"), 20),
            "data": clean_event_data(data.get("data")),
        },
    )
    return JsonResponse({"success": True, "id": record.id, "duplicate": not created})


@require_POST
@csrf_protect
def receive_feedback(request):
    data, error = read_json(request)
    if error:
        return error

    page_id = data.get("page_id")
    rating = data.get("rating")
    comment = data.get("comment")

    if page_id not in PAGE_IDS:
        return json_error("頁面識別碼錯誤")
    if rating not in ("like", "dislike"):
        return json_error("請選擇按讚或倒讚")
    if not isinstance(comment, str) or not comment.strip():
        return json_error("請填寫意見")
    if len(comment.strip()) > 2000:
        return json_error("意見不可超過 2000 字")

    record = Feedback.objects.create(page_id=page_id, rating=rating, comment=comment.strip())
    return JsonResponse({"success": True, "message": "感謝你的回饋，意見已儲存！", "id": record.id})
