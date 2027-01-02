import json, os

i18n_dir = 'src/i18n'

# Arabic and Hebrew translations (core keys)
ara_tr = {
    "analysis": "تحليل",
    "accounts": "الحسابات",
    "goals": "الأهداف",
    "lessons": "الدروس",
    "openings": "المفتوحات",
    "play": "اللعب",
    "profile": "الملف التعريفي",
    "puzzles": "الألغاز",
    "review": "مراجعة",
    "variants": "التغييرات",
    "home": "الرئيسية",
}

he_tr = {
    "analysis": "ניתוח",
    "accounts": "חשבונות",
    "goals": "מטרות",
    "lessons": "שיעורים",
    "openings": "פותחי פתיחה",
    "play": "משחק",
    "profile": "פרופיל",
    "puzzles": "חידות",
    "review": "סקירה",
    "home": "בית",
}

# Update Arabic JSON
ar_file = os.path.join(i18n_dir, 'ar.json')
if os.path.exists(ar_file):
    with open(ar_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    added = 0
    for k, v in ara_tr.items():
        if k not in data:
            data[k] = v
            added += 1
    if added > 0:
        with open(ar_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"Updated {ar_file}: +{added} keys")
else:
    with open(ar_file, 'w', encoding='utf-8') as f:
        json.dump(ara_tr, f, ensure_ascii=False, indent=2)
    print(f"Created {ar_file} with {len(ara_tr)} keys")

# Update Hebrew JSON
he_file = os.path.join(i18n_dir, 'he.json')
if os.path.exists(he_file):
    with open(he_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    added = 0
    for k, v in he_tr.items():
        if k not in data:
            data[k] = v
            added += 1
    if added > 0:
        with open(he_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"Updated {he_file}: +{added} keys")
else:
    with open(he_file, 'w', encoding='utf-8') as f:
        json.dump(he_tr, f, ensure_ascii=False, indent=2)
    print(f"Created {he_file} with {len(he_tr)} keys")

# Also update content files for Arabic and Hebrew
content_dir = os.path.join(i18n_dir, 'content')
for f in os.listdir(content_dir):
    if f.endswith('.json'):
        fp = os.path.join(content_dir, f)
        with open(fp, 'r', encoding='utf-8') as fh:
            try:
                data = json.load(fh)
                for lang in ['ar', 'he']:
                    tr = ara_tr if lang == 'ar' else he_tr
                    for k, v in tr.items():
                        if k not in data:
                            data[k] = v
                with open(fp, 'w', encoding='utf-8') as fh:
                    json.dump(data, fh, ensure_ascii=False, indent=2)
            except:
                pass

print("\nArabic and Hebrew i18n complete!")