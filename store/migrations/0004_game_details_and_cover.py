from django.db import migrations, models

I3 = "Intel Core i3 / AMD Ryzen 3"
I5 = "Intel Core i5 / AMD Ryzen 5"
I7 = "Intel Core i7 / AMD Ryzen 7"
DUAL = "雙核心處理器"
IGPU = "內建顯示晶片即可"
GTX750 = "GTX 750 Ti 或同級"
GTX1050 = "GTX 1050 或同級"
GTX1060 = "GTX 1060 或同級"
RTX2060 = "RTX 2060 或同級"

DETAILS = {
    "星港快遞": ("dodge", "🚀", "space", I3, 4, GTX750, 2, ["2～4 人分工送貨、修飛船", "每週更新新的送貨路線", "支援線上與同一台電腦合作"]),
    "麵包工坊大亂鬥": ("catch", "🥐", "indoor", I3, 4, IGPU, 1, ["4 人同畫面搶時間出餐", "40 種麵包食譜", "一局 5 分鐘，適合聚會"]),
    "深淵燈塔": ("find", "🗼", "sea", I5, 6, GTX1060, 3, ["手繪風海底場景", "20 道機關謎題", "約 8 小時主線劇情"]),
    "星際農場物語": ("catch", "🥕", "space", I3, 4, IGPU, 1, ["種植 60 種外星作物", "照顧動物、裝飾農場", "可和 1 位朋友一起經營"]),
    "雲端划船社": ("dodge", "🚣", "sky", I3, 4, IGPU, 1, ["2～4 人一起划船闖關", "雲端上的 12 條河道", "操作只需要兩個按鍵"]),
    "小鎮偵探團": ("find", "🔍", "city", I3, 4, GTX750, 2, ["4 人分頭蒐集線索", "每局隨機產生犯人", "語音討論找出真兇"]),
    "霧港謎案": ("find", "🕯️", "night", I5, 4, GTX750, 2, ["多結局推理劇情", "訪問 30 位小鎮居民", "線索筆記本自動整理"]),
    "方塊工地": ("stack", "🧱", "sky", DUAL, 2, IGPU, 1, ["免費遊玩", "和朋友一起蓋城鎮", "無限建造模式"]),
    "極速貓咪賽車": ("dodge", "🐱", "city", I5, 6, GTX1050, 2, ["最多 8 人同場競速", "16 條賽道與 30 種道具", "支援搖桿與鍵盤"]),
    "森林小屋日記": ("catch", "🍎", "forest", DUAL, 2, IGPU, 1, ["種菜、釣魚、蓋小屋", "和 20 種動物交朋友", "沒有時間壓力的慢步調"]),
    "末日地鐵站": ("dodge", "🚇", "night", I5, 6, GTX1060, 3, ["廢棄地鐵站探索", "物資管理與製作", "劇情偏黑暗，限 18 歲以上"]),
    "太空料理長": ("catch", "🍳", "space", I3, 4, GTX750, 2, ["2～4 人分工出餐", "50 道太空料理", "手忙腳亂的派對玩法"]),
    "夜行古城": ("find", "🏯", "night", I5, 6, GTX1060, 3, ["雙人合作解謎", "古城遺跡探索", "目前只有英文與日文介面"]),
    "像素釣魚趣": ("fishing", "🎣", "sea", DUAL, 2, IGPU, 1, ["收集 100 種魚", "每天 10 分鐘也能玩", "復古像素畫面"]),
    "機甲工坊": ("defense", "🤖", "city", I7, 8, RTX2060, 4, ["自由組裝機甲零件", "高深度戰鬥系統", "目前只有英文介面"]),
    "派對問答王": ("quiz", "🎤", "indoor", DUAL, 2, IGPU, 1, ["免費遊玩", "用手機當搖桿", "最多 8 人同時搶答"]),
    "雪山救援隊": ("dodge", "⛷️", "snow", I5, 4, GTX1050, 2, ["2～4 人合作救援", "隨機天氣與雪崩", "10 座雪山關卡"]),
    "筆記本塔防": ("defense", "✏️", "indoor", DUAL, 2, IGPU, 1, ["手繪筆記本風格", "40 個關卡", "可隨時暫停"]),
    "深海研究站": ("fishing", "🐙", "sea", I7, 8, RTX2060, 4, ["精緻海底畫面", "採集 80 種深海生物", "探索海底遺跡"]),
    "熊熊樂團": ("rhythm", "🐻", "indoor", I3, 4, IGPU, 1, ["30 首原創歌曲", "4 種樂器可選", "單人也能挑戰全部歌曲"]),
}


def fill_details(apps, schema_editor):
    Game = apps.get_model("store", "Game")
    for game in Game.objects.all():
        item = DETAILS.get(game.name)
        if not item:
            continue
        mode, icon, scene, cpu, threads, gpu, level, features = item
        game.play_mode = mode
        game.cover_icon = icon
        game.cover_scene = scene
        game.cpu_requirement = cpu
        game.cpu_threads = threads
        game.gpu_requirement = gpu
        game.gpu_level = level
        game.features = "\n".join(features)
        game.save()


class Migration(migrations.Migration):

    dependencies = [
        ("store", "0003_add_more_games"),
    ]

    operations = [
        migrations.AddField(model_name="game", name="cpu_requirement", field=models.CharField(default="雙核心處理器", max_length=60, verbose_name="處理器需求")),
        migrations.AddField(model_name="game", name="cpu_threads", field=models.PositiveSmallIntegerField(default=2, verbose_name="處理器最少執行緒")),
        migrations.AddField(model_name="game", name="gpu_requirement", field=models.CharField(default="內建顯示晶片即可", max_length=60, verbose_name="顯示卡需求")),
        migrations.AddField(model_name="game", name="gpu_level", field=models.PositiveSmallIntegerField(choices=[(1, "內建顯示晶片即可"), (2, "入門獨立顯卡"), (3, "中階獨立顯卡"), (4, "高階獨立顯卡")], default=1, verbose_name="顯示卡等級")),
        migrations.AddField(model_name="game", name="features", field=models.TextField(blank=True, verbose_name="遊戲特色（一行一項）")),
        migrations.AddField(model_name="game", name="play_mode", field=models.CharField(choices=[("catch", "接東西"), ("dodge", "閃避"), ("fishing", "釣魚"), ("find", "找線索"), ("rhythm", "節奏"), ("quiz", "問答"), ("defense", "防守"), ("stack", "堆疊")], default="catch", max_length=10, verbose_name="試玩玩法")),
        migrations.AddField(model_name="game", name="cover_icon", field=models.CharField(default="🎮", max_length=8, verbose_name="封面圖示")),
        migrations.AddField(model_name="game", name="cover_scene", field=models.CharField(choices=[("sky", "天空"), ("sea", "海洋"), ("space", "太空"), ("city", "城市"), ("forest", "森林"), ("snow", "雪山"), ("night", "夜晚"), ("indoor", "室內")], default="sky", max_length=10, verbose_name="封面場景")),
        migrations.RunPython(fill_details, migrations.RunPython.noop),
    ]
