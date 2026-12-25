import csv

from django.contrib import admin, messages
from django.http import HttpResponse
from django.urls import path
from django.utils import timezone

from .dashboard import dashboard
from .models import Edition, Feedback, Game, Library, RefundRequest, Tag, UIEvent

admin.site.site_header = "第16組 Steam Redesign 管理後台"
admin.site.site_title = "Steam Redesign 管理後台"
admin.site.index_title = "資料管理"


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ["name", "game_count"]
    search_fields = ["name"]

    @admin.display(description="遊戲數量")
    def game_count(self, obj):
        return obj.games.count()


class EditionInline(admin.TabularInline):
    model = Edition
    extra = 1


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display = ["name", "price", "discount", "sale_price", "rating", "supports_zh_tw", "players", "tag_list"]
    list_display_links = ["name"]
    list_editable = ["discount"]
    list_filter = ["tags", "rating", "supports_zh_tw"]
    search_fields = ["name", "description"]
    filter_horizontal = ["tags"]
    inlines = [EditionInline]
    fieldsets = [
        ("基本資料", {"fields": ["name", "description", "features", "tags"]}),
        ("封面與試玩", {"fields": ["cover_color", "cover_icon", "cover_scene", "play_mode"]}),
        ("價格", {"fields": ["price", "discount"]}),
        ("購買前重點", {"fields": ["rating", "supports_zh_tw", "min_players", "max_players"]}),
        ("電腦需求", {"fields": ["os_requirement", "cpu_requirement", "cpu_threads", "gpu_requirement", "gpu_level", "memory_gb", "storage_gb"]}),
    ]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("tags")

    @admin.display(description="折扣後價格")
    def sale_price(self, obj):
        return obj.final_price

    @admin.display(description="遊玩人數")
    def players(self, obj):
        return obj.players_display

    @admin.display(description="標籤")
    def tag_list(self, obj):
        return "、".join(tag.name for tag in obj.tags.all())


@admin.register(Edition)
class EditionAdmin(admin.ModelAdmin):
    list_display = ["game", "name", "price"]
    list_filter = ["game"]
    search_fields = ["game__name", "name"]


@admin.register(Library)
class LibraryAdmin(admin.ModelAdmin):
    list_display = ["user", "game", "purchased_at", "playtime_hours", "refund_status"]
    list_filter = ["user", "game"]
    search_fields = ["user__username", "game__name"]
    list_select_related = ["user", "game"]
    date_hierarchy = "purchased_at"

    @admin.display(description="退款狀態")
    def refund_status(self, obj):
        refund = obj.active_refund
        if refund:
            return f"{refund.number} {refund.get_status_display()}"
        if obj.is_refund_eligible:
            return f"可退款（剩 {obj.refund_days_left} 天）"
        return "不可退款"


@admin.register(RefundRequest)
class RefundRequestAdmin(admin.ModelAdmin):
    list_display = ["number", "applicant", "game", "reason", "method", "status", "created_at"]
    list_display_links = ["number"]
    list_filter = ["status", "reason", "method"]
    search_fields = ["library_item__user__username", "library_item__game__name", "note"]
    list_select_related = ["library_item__user", "library_item__game"]
    readonly_fields = ["created_at"]
    actions = ["approve_requests", "reject_requests"]

    @admin.display(description="申請編號", ordering="id")
    def number(self, obj):
        return obj.number

    @admin.display(description="申請人", ordering="library_item__user__username")
    def applicant(self, obj):
        return obj.library_item.user.username

    @admin.display(description="遊戲", ordering="library_item__game__name")
    def game(self, obj):
        return obj.library_item.game.name

    @admin.action(description="將選取的申請改為「已核准」")
    def approve_requests(self, request, queryset):
        updated = queryset.update(status="approved")
        self.message_user(request, f"已核准 {updated} 筆退款申請。", messages.SUCCESS)

    @admin.action(description="將選取的申請改為「已拒絕」")
    def reject_requests(self, request, queryset):
        updated = queryset.update(status="rejected")
        self.message_user(request, f"已拒絕 {updated} 筆退款申請。", messages.WARNING)


def export_csv(filename, header, rows):
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    response.write("\ufeff")
    writer = csv.writer(response)
    writer.writerow(header)
    for row in rows:
        writer.writerow(row)
    return response


@admin.register(UIEvent)
class UIEventAdmin(admin.ModelAdmin):
    list_display = ["id", "event_type", "page_id", "target_id", "short_session", "seq", "local_time", "data", "test_phase"]
    list_filter = ["event_type", "page_id", "test_phase", "ui_version"]
    search_fields = ["target_id", "session_id", "event_id"]
    date_hierarchy = "occurred_at"
    list_per_page = 100
    actions = ["export_events_csv"]
    readonly_fields = [f.name for f in UIEvent._meta.fields]

    def has_add_permission(self, request):
        return False

    @admin.display(description="使用階段")
    def short_session(self, obj):
        return obj.session_id[:8]

    @admin.display(description="發生時間", ordering="occurred_at")
    def local_time(self, obj):
        return timezone.localtime(obj.occurred_at).strftime("%m/%d %H:%M:%S")

    @admin.action(description="匯出選取的操作紀錄（CSV）")
    def export_events_csv(self, request, queryset):
        header = ["id", "event_id", "session_id", "seq", "event_type", "page_id", "target_id",
                  "occurred_at", "ui_version", "test_phase", "visible_ms", "result_count", "data", "created_at"]
        rows = (
            [e.id, e.event_id, e.session_id, e.seq, e.event_type, e.page_id, e.target_id,
             timezone.localtime(e.occurred_at).isoformat(), e.ui_version, e.test_phase,
             e.data.get("visible_ms", ""), e.data.get("result_count", ""), e.data,
             timezone.localtime(e.created_at).isoformat()]
            for e in queryset.order_by("id")
        )
        return export_csv("ui_events.csv", header, rows)


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ["id", "page_id", "rating", "short_comment", "created_at"]
    list_filter = ["rating", "page_id"]
    search_fields = ["comment"]
    date_hierarchy = "created_at"
    actions = ["export_feedback_csv"]

    @admin.display(description="意見內容")
    def short_comment(self, obj):
        return obj.comment if len(obj.comment) <= 40 else obj.comment[:40] + "…"

    @admin.action(description="匯出選取的回饋（CSV）")
    def export_feedback_csv(self, request, queryset):
        header = ["id", "page_id", "rating", "comment", "created_at"]
        rows = (
            [f.id, f.page_id, f.rating, f.comment, timezone.localtime(f.created_at).isoformat()]
            for f in queryset.order_by("id")
        )
        return export_csv("feedback.csv", header, rows)


original_get_urls = admin.site.get_urls


def get_admin_urls():
    custom_urls = [
        path("dashboard/", admin.site.admin_view(dashboard), name="dashboard"),
    ]
    return custom_urls + original_get_urls()


admin.site.get_urls = get_admin_urls
admin.site.index_template = "admin/store_index.html"
