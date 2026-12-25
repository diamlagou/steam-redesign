from datetime import timedelta

from django.contrib import admin
from django.contrib.admin.views.decorators import staff_member_required
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.shortcuts import render

from .models import Feedback, UIEvent

PAGE_NAMES = {
    "home": "首頁",
    "index": "首頁",
    "search": "搜尋",
    "game": "遊戲頁",
    "library": "收藏庫",
    "refund": "申請退款",
    "refund_confirm": "確認退款",
    "refund_done": "退款完成",
    "login": "登入",
    "signup": "註冊",
}

EVENT_NAMES = {
    "page_view": "進入頁面",
    "page_duration": "停留時間",
    "nav_click": "連結點擊",
    "button_click": "按鈕點擊",
    "search": "搜尋",
    "filter_change": "篩選",
    "form_invalid": "表單錯誤",
    "feedback_submit": "送出回饋",
    "minigame_start": "開始試玩",
    "minigame_end": "試玩結束",
    "pc_check": "檢查電腦",
}

TARGET_NAMES = {
    "nav_home": "導覽：首頁",
    "minigame_replay": "試玩：再玩一次",
    "minigame_close": "試玩：關閉",
    "nav_search": "導覽：找遊戲",
    "nav_library": "導覽：收藏庫",
    "nav_login": "導覽：登入",
    "nav_signup": "導覽：註冊",
    "breadcrumb_home": "麵包屑：首頁",
    "result_game_card": "搜尋結果遊戲卡片",
    "sale_game_card": "首頁特價遊戲卡片",
    "quick_search_submit": "快速找遊戲",
    "keyword_search_submit": "關鍵字搜尋",
    "filter_apply": "套用篩選",
    "filter_remove": "移除單一條件",
    "filter_clear_all": "清除全部條件",
    "empty_clear_all": "無結果時清除條件",
    "empty_library_search": "空收藏庫去找遊戲",
    "add_to_library": "加入收藏庫",
    "owned_go_library": "已擁有前往收藏庫",
    "check_pc": "檢查我的電腦",
    "start_game": "開始遊戲",
    "refund_open": "申請退款",
    "refund_next": "退款下一步",
    "refund_edit": "退款返回修改",
    "refund_cancel": "取消退款",
    "refund_submit": "確認送出退款",
    "refund_done_library": "退款完成回收藏庫",
    "login_submit": "登入",
    "login_to_signup": "登入頁前往註冊",
    "login_to_add": "登入後加入收藏庫",
    "signup_submit": "註冊",
    "logout": "登出",
}

PHASE_CHOICES = [
    ("visit", "別組互訪（visit）"),
    ("self_test", "組員自測（self_test）"),
    ("all", "全部資料"),
]

FEEDBACK_MATCH_SECONDS = 60


def page_name(page_id):
    return PAGE_NAMES.get(page_id, page_id or "未知")


def target_name(event_type, target_id):
    if target_id in TARGET_NAMES:
        return TARGET_NAMES[target_id]
    return target_id or EVENT_NAMES.get(event_type, event_type)


def feedback_phase_map():
    submits = list(
        UIEvent.objects.filter(event_type="feedback_submit").values("page_id", "occurred_at", "test_phase", "data")
    )
    phases = {}
    for item in Feedback.objects.all():
        best = None
        best_gap = None
        for event in submits:
            if event["page_id"] != item.page_id:
                continue
            if (event["data"] or {}).get("rating") != item.rating:
                continue
            gap = abs((event["occurred_at"] - item.created_at).total_seconds())
            if gap <= FEEDBACK_MATCH_SECONDS and (best_gap is None or gap < best_gap):
                best = event["test_phase"]
                best_gap = gap
        phases[item.id] = best or "visit"
    return phases


def valid_ms(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    if value < 0:
        return None
    return value


@staff_member_required
def dashboard(request):
    phase = request.GET.get("phase", "visit")
    if phase not in dict(PHASE_CHOICES):
        phase = "visit"

    events = UIEvent.objects.all()
    if phase != "all":
        events = events.filter(test_phase=phase)

    phase_map = feedback_phase_map()
    feedback_ids = [fid for fid, p in phase_map.items() if phase == "all" or p == phase]
    feedbacks = Feedback.objects.filter(id__in=feedback_ids)

    total_events = events.count()
    total_sessions = events.values("session_id").distinct().count()
    total_likes = feedbacks.filter(rating="like").count()
    total_dislikes = feedbacks.filter(rating="dislike").count()

    daily = (
        events.annotate(day=TruncDate("occurred_at"))
        .values("day")
        .annotate(count=Count("id"))
        .order_by("day")
    )
    chart_labels = []
    chart_values = []
    previous = None
    for row in daily:
        day = row["day"]
        if previous is not None:
            gap_day = previous + timedelta(days=1)
            while gap_day < day:
                chart_labels.append(gap_day.strftime("%m/%d"))
                chart_values.append(0)
                gap_day += timedelta(days=1)
        chart_labels.append(day.strftime("%m/%d"))
        chart_values.append(row["count"])
        previous = day

    event_rows = events.values("event_type").annotate(count=Count("id")).order_by("-count")
    event_labels = [EVENT_NAMES.get(r["event_type"], r["event_type"]) for r in event_rows]
    event_values = [r["count"] for r in event_rows]

    view_rows = (
        events.filter(event_type="page_view")
        .values("page_id")
        .annotate(count=Count("id"))
        .order_by("-count")
    )
    page_labels = [page_name(r["page_id"]) for r in view_rows]
    page_values = [r["count"] for r in view_rows]

    action_rows = (
        events.filter(event_type__in=["button_click", "nav_click"])
        .exclude(target_id="")
        .values("target_id")
        .annotate(count=Count("id"))
        .order_by("-count")[:10]
    )
    action_labels = [target_name("", r["target_id"]) for r in action_rows]
    action_values = [r["count"] for r in action_rows]

    duration_totals = {}
    for row in events.filter(event_type="page_duration").values("page_id", "data"):
        ms = valid_ms((row["data"] or {}).get("visible_ms"))
        if ms is None:
            continue
        total, count = duration_totals.get(row["page_id"], (0, 0))
        duration_totals[row["page_id"]] = (total + ms, count + 1)
    duration_rows = sorted(
        ((pid, total / count / 1000) for pid, (total, count) in duration_totals.items() if count),
        key=lambda item: item[1],
        reverse=True,
    )
    duration_labels = [page_name(pid) for pid, _ in duration_rows]
    duration_values = [round(sec, 1) for _, sec in duration_rows]

    feedback_rows = feedbacks.values("page_id", "rating").annotate(count=Count("id"))
    feedback_pages = {}
    for row in feedback_rows:
        likes, dislikes = feedback_pages.get(row["page_id"], (0, 0))
        if row["rating"] == "like":
            likes += row["count"]
        else:
            dislikes += row["count"]
        feedback_pages[row["page_id"]] = (likes, dislikes)
    feedback_order = sorted(feedback_pages.items(), key=lambda item: sum(item[1]), reverse=True)
    feedback_labels = [page_name(pid) for pid, _ in feedback_order]
    feedback_likes = [v[0] for _, v in feedback_order]
    feedback_dislikes = [v[1] for _, v in feedback_order]

    searches = events.filter(event_type="search")
    search_total = searches.count()
    search_zero = sum(1 for d in searches.values_list("data", flat=True) if (d or {}).get("result_count") == 0)
    filters = events.filter(event_type="filter_change")
    filter_total = filters.count()
    filter_zero = sum(1 for d in filters.values_list("data", flat=True) if (d or {}).get("result_count") == 0)
    form_invalid_total = events.filter(event_type="form_invalid").count()

    analysis_results = []
    if page_values:
        analysis_results.append({
            "title": "瀏覽次數最多的頁面",
            "description": f"{page_labels[0]}共被瀏覽 {page_values[0]} 次，是使用者最常進入的頁面，改版時應優先檢查。",
        })
    if duration_values:
        analysis_results.append({
            "title": "平均可見時間最長的頁面",
            "description": f"{duration_labels[0]}平均可見 {duration_values[0]} 秒。時間長可能是內容吸引人，也可能是找資訊費力，需搭配回饋判斷。",
        })
    feedback_total = total_likes + total_dislikes
    if feedback_total:
        like_rate = round(total_likes / feedback_total * 100, 1)
        analysis_results.append({
            "title": "整體按讚率",
            "description": f"共 {feedback_total} 則回饋，按讚 {total_likes} 則、倒讚 {total_dislikes} 則，按讚率 {like_rate}%。倒讚的文字意見請到「使用者回饋」查看。",
        })
    if search_total or filter_total:
        parts = []
        if search_total:
            parts.append(f"搜尋 {search_total} 次，其中 {search_zero} 次沒有結果")
        if filter_total:
            parts.append(f"篩選 {filter_total} 次，其中 {filter_zero} 次沒有結果")
        analysis_results.append({
            "title": "搜尋與篩選",
            "description": "；".join(parts) + "。0 筆結果的比例越高，越需要檢查搜尋提示與篩選條件。",
        })
    if form_invalid_total:
        analysis_results.append({
            "title": "表單錯誤",
            "description": f"共發生 {form_invalid_total} 次表單錯誤（登入、註冊、退款原因未填等），可檢查欄位提示是否清楚。",
        })

    context = {
        **admin.site.each_context(request),
        "title": "使用者行為 Dashboard",
        "phase": phase,
        "phase_choices": PHASE_CHOICES,
        "total_events": total_events,
        "total_sessions": total_sessions,
        "total_likes": total_likes,
        "total_dislikes": total_dislikes,
        "chart_labels": chart_labels,
        "chart_values": chart_values,
        "event_labels": event_labels,
        "event_values": event_values,
        "page_labels": page_labels,
        "page_values": page_values,
        "action_labels": action_labels,
        "action_values": action_values,
        "duration_labels": duration_labels,
        "duration_values": duration_values,
        "feedback_labels": feedback_labels,
        "feedback_likes": feedback_likes,
        "feedback_dislikes": feedback_dislikes,
        "analysis_results": analysis_results,
    }
    return render(request, "admin/dashboard.html", context)
