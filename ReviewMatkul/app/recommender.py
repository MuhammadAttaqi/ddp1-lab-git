"""Kuis rekomendasi prodi ala Akinator + rekomendasi matkul pilihan.

Cara kerja:
1. Setiap prodi punya PROFIL: seberapa penting tiap minat (0 sampai 1) di prodi itu.
2. Setiap pertanyaan mengukur satu minat. Jawaban 5 tingkat dianggap bukti, dan peluang tiap prodi
   diperbarui dengan aturan Bayes (Naive Bayes). Lihat `posterior()`.
3. Pertanyaan berikutnya dipilih yang paling mengurangi ketidakpastian (entropi) pada peluang prodi
   saat ini, seperti Akinator memilih pertanyaan yang paling membelah kandidat. Lihat `next_question()`.
4. Kuis berhenti saat sudah yakin atau pertanyaan habis, lalu matkul pilihan diurutkan dari
   kecocokan minat kamu dengan topik matkul. Lihat `rank_electives()`.

Semua fungsi di sini murni (tanpa database dan session) supaya mudah diuji.

CATATAN: nilai di PRODI_PROFILES adalah perkiraan kami berdasarkan deskripsi publik tiap prodi,
bukan data resmi. Silakan ubah sesuai kurikulum terbaru.
"""
from __future__ import annotations

import math
import re
from dataclasses import dataclass
from typing import Optional

# ---------------------------------------------------------------- data domain

TRAITS = {
    "coding": "ngoding dan bikin aplikasi",
    "math": "matematika dan logika",
    "data": "data dan kecerdasan artifisial",
    "bisnis": "bisnis dan organisasi",
    "sistem": "sistem komputer, jaringan, dan keamanan",
    "orang": "bekerja dengan orang dan memahami kebutuhan pengguna",
}

PRODI_NAMES = {"IK": "Ilmu Komputer", "SI": "Sistem Informasi", "KA": "Kecerdasan Artifisial"}

# Seberapa kuat tiap minat di prodi tersebut (0 sampai 1). Perkiraan, lihat catatan di atas.
PRODI_PROFILES = {
    "IK": {"coding": 0.85, "math": 0.75, "data": 0.55, "bisnis": 0.20, "sistem": 0.85, "orang": 0.30},
    "SI": {"coding": 0.50, "math": 0.30, "data": 0.55, "bisnis": 0.95, "sistem": 0.40, "orang": 0.90},
    "KA": {"coding": 0.85, "math": 0.90, "data": 0.95, "bisnis": 0.20, "sistem": 0.30, "orang": 0.30},
}

LEVELS = 5  # jawaban 0 (nggak banget) sampai 4 (banget)
SIGMA = 0.40  # seberapa longgar orang menjawab dibanding profil prodi (makin besar, tebakan makin hati-hati)
MIN_QUESTIONS = 5  # minimal pertanyaan terjawab sebelum boleh berhenti lebih awal
MIN_TRAITS = 4  # dan minimal bidang berbeda yang sudah ditanya, agar satu bidang tidak menentukan sendirian
MAX_QUESTIONS = 8  # batas pertanyaan prodi
CONFIDENT = 0.85  # berhenti lebih awal jika peluang teratas sudah segini


@dataclass(frozen=True)
class Question:
    id: str
    trait: str
    text: str
    weight: float = 1.0  # pertanyaan kedua pada minat yang sama dihitung lebih kecil agar tidak dobel


QUESTIONS = [
    Question("coding1", "coding", "Aku senang begadang ngoprek kode sampai programnya akhirnya jalan."),
    Question("coding2", "coding", "Aku sering kepikiran bikin aplikasi atau website sendiri.", 0.6),
    Question("math1", "math", "Aku nggak keberatan ketemu rumus dan pembuktian yang abstrak."),
    Question("math2", "math", "Aku suka soal logika dan teka-teki yang butuh mikir lama.", 0.6),
    Question("data1", "data", "Aku penasaran gimana komputer bisa belajar dari data, misalnya rekomendasi video."),
    Question("data2", "data", "Aku suka mencari pola dari angka dan grafik.", 0.6),
    Question("bisnis1", "bisnis", "Aku tertarik gimana perusahaan bisa jalan lebih efisien lewat teknologi."),
    Question("bisnis2", "bisnis", "Aku betah baca studi kasus bisnis dan menggambar alur kerja.", 0.6),
    Question("sistem1", "sistem", "Aku penasaran apa yang terjadi di dalam komputer dan jaringan, sampai level hardware."),
    Question("sistem2", "sistem", "Aku tertarik soal keamanan: gimana sistem dibobol dan dilindungi.", 0.6),
    Question("orang1", "orang", "Aku nyaman ngobrol dengan calon pengguna untuk mencari tahu kebutuhan mereka."),
    Question("orang2", "orang", "Aku lebih suka kerja kelompok daripada sendirian.", 0.6),
]
QUESTION_BY_ID = {q.id: q for q in QUESTIONS}

# Pertanyaan terakhir: tidak memengaruhi tebakan prodi, hanya memengaruhi urutan matkul pilihan.
LOAD_QUESTION = Question("load", "load", "Aku siap kalau semesterku penuh tugas dan proyek besar.")
ALL_QUESTIONS = {**QUESTION_BY_ID, "load": LOAD_QUESTION}

ANSWER_LABELS = ["Nggak banget", "Kurang", "Biasa aja", "Suka", "Banget"]

Answers = list[tuple[str, Optional[int]]]  # (id pertanyaan, jawaban 0-4 atau None jika dilewati)


# ---------------------------------------------------------------- inferensi prodi

def _level_probs(mu: float) -> list[float]:
    """P(jawaban = k | profil mu): jawaban paling mungkin yang paling dekat dengan mu."""
    weights = [math.exp(-((k / (LEVELS - 1) - mu) ** 2) / (2 * SIGMA**2)) for k in range(LEVELS)]
    total = sum(weights)
    return [w / total for w in weights]


def posterior(answers: Answers) -> dict[str, float]:
    """Peluang tiap prodi setelah melihat jawaban. Awalnya seimbang."""
    logp = {p: 0.0 for p in PRODI_PROFILES}
    for qid, level in answers:
        q = QUESTION_BY_ID.get(qid)
        if q is None or level is None:
            continue
        for p, profile in PRODI_PROFILES.items():
            logp[p] += q.weight * math.log(_level_probs(profile[q.trait])[level])
    top = max(logp.values())
    exp = {p: math.exp(v - top) for p, v in logp.items()}
    total = sum(exp.values())
    return {p: v / total for p, v in exp.items()}


def entropy(dist: dict[str, float]) -> float:
    return -sum(v * math.log2(v) for v in dist.values() if v > 0)


def _expected_entropy(post: dict[str, float], q: Question) -> float:
    """Rata-rata entropi tebakan setelah pertanyaan q dijawab, diboboti peluang tiap jawaban."""
    probs = {p: _level_probs(PRODI_PROFILES[p][q.trait]) for p in PRODI_PROFILES}
    total = 0.0
    for k in range(LEVELS):
        p_k = sum(post[p] * probs[p][k] for p in post)
        if p_k <= 0:
            continue
        updated = {p: post[p] * probs[p][k] ** q.weight for p in post}
        z = sum(updated.values())
        total += p_k * entropy({p: v / z for p, v in updated.items()})
    return total


def next_question(answers: Answers) -> Optional[Question]:
    """Pertanyaan prodi yang paling informatif saat ini, atau None jika sudah habis."""
    asked = {qid for qid, _ in answers}
    post = posterior(answers)
    candidates = [q for q in QUESTIONS if q.id not in asked]
    if not candidates:
        return None
    return min(candidates, key=lambda q: _expected_entropy(post, q))


def phase(answers: Answers) -> str:
    """'prodi' (masih menebak), 'load' (tinggal pertanyaan terakhir), atau 'done'."""
    if any(qid == "load" for qid, _ in answers):
        return "done"
    prodi_answers = [(qid, lv) for qid, lv in answers if qid != "load"]
    answered = [qid for qid, lv in prodi_answers if lv is not None]
    traits_covered = {QUESTION_BY_ID[qid].trait for qid in answered}
    confident = (
        len(answered) >= MIN_QUESTIONS
        and len(traits_covered) >= MIN_TRAITS
        and max(posterior(answers).values()) >= CONFIDENT
    )
    if len(prodi_answers) >= MAX_QUESTIONS or confident or next_question(answers) is None:
        return "load"
    return "prodi"


def current_question(answers: Answers) -> Optional[Question]:
    ph = phase(answers)
    if ph == "prodi":
        return next_question(answers)
    if ph == "load":
        return LOAD_QUESTION
    return None


# ---------------------------------------------------------------- profil pengguna

def user_vector(answers: Answers) -> dict[str, float]:
    """Minat pengguna per bidang (0 sampai 1). Bidang yang tidak ditanyakan diisi perkiraan dari tebakan prodi."""
    post = posterior(answers)
    vec = {}
    for trait in TRAITS:
        num = den = 0.0
        for qid, level in answers:
            q = QUESTION_BY_ID.get(qid)
            if q and q.trait == trait and level is not None:
                num += q.weight * level / (LEVELS - 1)
                den += q.weight
        vec[trait] = num / den if den else sum(post[p] * PRODI_PROFILES[p][trait] for p in post)
    return vec


def load_preference(answers: Answers) -> Optional[float]:
    """0 sampai 1 seberapa siap pengguna menghadapi beban berat, atau None jika dilewati."""
    for qid, level in answers:
        if qid == "load" and level is not None:
            return level / (LEVELS - 1)
    return None


def explain(answers: Answers, prodi: str, limit: int = 3) -> list[str]:
    """Bidang yang paling mendorong hasil: pengguna menjawab tinggi dan bidang itu inti di prodi tersebut."""
    vec = user_vector(answered_only(answers))
    answered_traits = {QUESTION_BY_ID[qid].trait for qid, lv in answers if qid in QUESTION_BY_ID and lv is not None}
    scored = [
        (vec[t] * PRODI_PROFILES[prodi][t], t)
        for t in answered_traits
        if vec[t] >= 0.6 and PRODI_PROFILES[prodi][t] >= 0.6
    ]
    return [TRAITS[t] for _, t in sorted(scored, reverse=True)[:limit]]


def answer_pattern_note(answers: Answers) -> Optional[str]:
    """Peringatan jika hampir semua jawaban sama ekstrem, karena hasilnya jadi kurang membedakan."""
    levels = [lv for qid, lv in answers if qid in QUESTION_BY_ID and lv is not None]
    if len(levels) < 6:
        return None
    if sum(1 for lv in levels if lv == LEVELS - 1) / len(levels) >= 0.8:
        return 'Kamu menjawab "Banget" hampir untuk semua pertanyaan, jadi hasilnya kurang bisa membedakan. Coba ulangi dengan lebih selektif.'
    if sum(1 for lv in levels if lv == 0) / len(levels) >= 0.8:
        return 'Kamu menjawab "Nggak banget" hampir untuk semua pertanyaan, jadi hasilnya kurang bisa membedakan. Coba ulangi dengan lebih selektif.'
    return None


def answered_only(answers: Answers) -> Answers:
    return [(qid, lv) for qid, lv in answers if lv is not None]


# ---------------------------------------------------------------- matkul

# Kata atau frasa kunci per bidang untuk memperkirakan sifat matkul dari nama, topik, dan deskripsinya.
# Dicocokkan sebagai kata utuh, supaya "presentasi" tidak ikut cocok di dalam "merepresentasikan".
LEXICON = {
    "coding": ("pemrograman", "programming", "framework", "web", "algoritma", "perangkat lunak", "software", "game",
               "grafika", "object", "gui", "deploy", "socket", "aplikasi", "kode", "robot", "robotika", "basis data"),
    "math": ("matematika", "kalkulus", "logika", "pembuktian", "probabilitas", "statistik", "statistika", "aljabar",
             "himpunan", "kombinatorika", "automata", "kriptografi", "cipher", "regresi", "peluang", "fisika",
             "peramalan", "kuantitatif", "optimasi", "penalaran", "probabilistik", "graf"),
    "data": ("data", "statistik", "regresi", "klasifikasi", "clustering", "neural", "mesin", "citra", "bahasa alami",
             "bahasa lisan", "ujaran", "audio", "sinyal", "embedding", "transformer", "visualisasi", "pola", "cnn",
             "analitika", "kecerdasan artifisial", "ai", "machine learning", "pemelajaran", "pembelajaran", "learning",
             "reinforcement", "agen", "pengetahuan", "knowledge graph", "pencarian", "bioinformatika", "biologis",
             "sains data", "pemodelan", "peramalan", "dokumen"),
    "bisnis": ("bisnis", "proses bisnis", "manajemen", "organisasi", "erp", "perusahaan", "tata kelola", "e-commerce",
               "pemasaran", "audit", "keuangan", "proyek ti", "pembayaran", "agile", "kebijakan"),
    "sistem": ("assembly", "hardware", "jaringan", "routing", "tcp", "memori", "instruksi", "rangkaian", "boolean",
               "keamanan", "firewall", "intrusi", "pentest", "serangan", "kriptografi", "infrastruktur", "arsitektur",
               "pipeline", "sensor", "perangkat tepi", "latensi", "energi", "konektivitas", "embedded", "sistem operasi"),
    "orang": ("wawancara", "stakeholder", "pengguna", "usability", "interaksi manusia", "kelompok", "presentasi",
              "studi kasus", "prototyping", "kebutuhan", "ux", "antarmuka"),
}
_LEXICON_RE = {
    trait: re.compile(r"\b(?:" + "|".join(re.escape(w) for w in words) + r")\b") for trait, words in LEXICON.items()
}


def infer_course_traits(name: str, topics: str = "", description: str = "") -> dict[str, float]:
    """Bobot 0 sampai 1 per bidang dari kecocokan kata kunci. Matkul tanpa kecocokan menghasilkan dict kosong."""
    text = f"{name} {topics} {description}".casefold()
    out = {}
    for trait, pattern in _LEXICON_RE.items():
        hits = len({m.group(0) for m in pattern.finditer(text)})  # kata berbeda, bukan jumlah kemunculan
        if hits:
            out[trait] = min(1.0, hits / 2)
    return out


@dataclass
class Candidate:
    key: int
    traits: dict[str, float]
    level: Optional[str]  # 'santai' | 'sedang' | 'berat' | None
    prodi_pilihan: frozenset[str]
    prodi_wajib: frozenset[str] = frozenset()  # prodi yang mewajibkan matkul ini (tidak perlu "direkomendasikan")


@dataclass
class Ranked:
    key: int
    score: float
    reasons: list[str]


LOW_LOAD_PENALTY = 0.20  # matkul berat untuk yang tidak siap beban berat
LOW_LOAD_BONUS = 0.05
PRODI_BONUS = 0.08  # matkul yang memang pilihan di prodi hasil tebakan


def rank_electives(
    vec: dict[str, float], load_pref: Optional[float], top_prodi: str, candidates: list[Candidate], limit: int = 5
) -> list[Ranked]:
    """Urutkan matkul pilihan. Skor dasar = rata-rata (minat - 0,5) pada bidang yang disentuh matkul itu."""
    ranked = []
    for c in candidates:
        if not c.traits or top_prodi in c.prodi_wajib:
            continue
        weight = sum(c.traits.values())
        contributions = {t: (vec[t] - 0.5) * w for t, w in c.traits.items()}
        score = sum(contributions.values()) / weight
        if top_prodi in c.prodi_pilihan:
            score += PRODI_BONUS
        if load_pref is not None and load_pref <= 0.25:
            if c.level == "berat":
                score -= LOW_LOAD_PENALTY
            elif c.level == "santai":
                score += LOW_LOAD_BONUS
        liked = sorted((v, t) for t, v in contributions.items() if v > 0)
        reasons = [TRAITS[t] for _, t in reversed(liked)][:2]
        ranked.append(Ranked(c.key, score, reasons))
    ranked.sort(key=lambda r: -r.score)
    return ranked[:limit]
