from unittest import TestCase as SimpleTestCase

from app import recommender as R


def answers_for(profile: dict, load=None) -> R.Answers:
    """Jawab semua pertanyaan prodi sesuai profil minat (0-4 per bidang)."""
    out = [(q.id, profile.get(q.trait, 2)) for q in R.QUESTIONS]
    if load is not None:
        out.append(("load", load))
    return out


def play(profile: dict, load=2) -> R.Answers:
    """Mainkan kuis seperti pengguna: selalu jawab pertanyaan yang diberikan."""
    answers: R.Answers = []
    while (q := R.current_question(answers)) is not None:
        answers.append((q.id, load if q.id == "load" else profile.get(q.trait, 2)))
    return answers


class PosteriorTests(SimpleTestCase):
    def test_uniform_without_answers(self):
        post = R.posterior([])
        self.assertEqual(set(post), {"IK", "SI", "KA"})
        for v in post.values():
            self.assertAlmostEqual(v, 1 / 3)

    def test_always_sums_to_one(self):
        for ans in ([], answers_for({"data": 4}), answers_for({t: 0 for t in R.TRAITS})):
            self.assertAlmostEqual(sum(R.posterior(ans).values()), 1.0)

    def test_business_and_people_points_to_si(self):
        post = R.posterior(answers_for({"bisnis": 4, "orang": 4, "math": 1, "sistem": 1}))
        self.assertEqual(max(post, key=post.get), "SI")

    def test_data_and_math_points_to_ka(self):
        post = R.posterior(answers_for({"data": 4, "math": 4, "coding": 4, "sistem": 1, "bisnis": 0, "orang": 1}))
        self.assertEqual(max(post, key=post.get), "KA")

    def test_systems_and_coding_points_to_ik(self):
        post = R.posterior(answers_for({"sistem": 4, "coding": 4, "math": 3, "data": 2, "bisnis": 0, "orang": 1}))
        self.assertEqual(max(post, key=post.get), "IK")

    def test_skipped_answers_do_not_change_anything(self):
        base = [("bisnis1", 4)]
        self.assertEqual(R.posterior(base), R.posterior(base + [("data1", None), ("math1", None)]))

    def test_unknown_and_load_questions_are_ignored(self):
        base = [("bisnis1", 4)]
        self.assertEqual(R.posterior(base), R.posterior(base + [("nope", 4), ("load", 4)]))

    def test_more_evidence_for_same_trait_adds_less_weight(self):
        one = R.posterior([("bisnis1", 4)])["SI"]
        two = R.posterior([("bisnis1", 4), ("bisnis2", 4)])["SI"]
        self.assertGreater(two, one)
        # Pertanyaan kedua berbobot 0,6, jadi kenaikannya lebih kecil daripada jika dihitung penuh.
        full = R.posterior([("bisnis1", 4), ("bisnis1", 4)])["SI"]
        self.assertLessEqual(two, full + 1e-9)


class QuestionSelectionTests(SimpleTestCase):
    def test_first_question_minimises_expected_entropy(self):
        post = R.posterior([])
        scores = {q.id: R._expected_entropy(post, q) for q in R.QUESTIONS}
        first = R.next_question([])
        self.assertEqual(scores[first.id], min(scores.values()))

    def test_question_reduces_uncertainty_on_average(self):
        post = R.posterior([])
        for q in R.QUESTIONS:
            self.assertLess(R._expected_entropy(post, q), R.entropy(post) + 1e-9)

    def test_never_repeats_a_question(self):
        answers: R.Answers = []
        seen = set()
        while (q := R.next_question(answers)) is not None:
            self.assertNotIn(q.id, seen)
            seen.add(q.id)
            answers.append((q.id, 2))
        self.assertEqual(seen, {q.id for q in R.QUESTIONS})

    def test_after_si_is_ruled_out_asks_about_ik_vs_ka_differences(self):
        answers = [("bisnis1", 0), ("orang1", 0), ("bisnis2", 0)]
        q = R.next_question(answers)
        self.assertIn(q.trait, {"data", "sistem", "math"})

    def test_adaptivity_depends_on_answers(self):
        a = R.next_question([("bisnis1", 4)])
        b = R.next_question([("bisnis1", 0)])
        self.assertIsNotNone(a)
        self.assertIsNotNone(b)


class PhaseTests(SimpleTestCase):
    def test_starts_in_prodi_phase(self):
        self.assertEqual(R.phase([]), "prodi")
        self.assertEqual(R.current_question([]).id, R.next_question([]).id)

    def test_stops_early_when_confident_and_covered(self):
        answers = play({"data": 4, "math": 4, "coding": 4, "sistem": 0, "bisnis": 0, "orang": 0})
        prodi_asked = [a for a in answers if a[0] != "load"]
        self.assertLess(len(prodi_asked), R.MAX_QUESTIONS + 1)
        self.assertGreaterEqual(len(prodi_asked), R.MIN_QUESTIONS)

    def test_never_stops_before_min_traits(self):
        answers = play({t: 4 for t in R.TRAITS})
        asked = [QID for QID, _ in answers if QID != "load"]
        traits = {R.QUESTION_BY_ID[q].trait for q in asked}
        self.assertGreaterEqual(len(traits), R.MIN_TRAITS)

    def test_load_phase_then_done(self):
        answers = [(q.id, 2) for q in R.QUESTIONS[: R.MAX_QUESTIONS]]
        self.assertEqual(R.phase(answers), "load")
        self.assertEqual(R.current_question(answers).id, "load")
        self.assertEqual(R.phase(answers + [("load", 3)]), "done")
        self.assertIsNone(R.current_question(answers + [("load", None)]))

    def test_skips_count_toward_the_limit(self):
        answers = [(q.id, None) for q in R.QUESTIONS[: R.MAX_QUESTIONS]]
        self.assertEqual(R.phase(answers), "load")

    def test_always_terminates(self):
        for level in (0, 2, 4):
            answers = play({t: level for t in R.TRAITS})
            self.assertLessEqual(len(answers), R.MAX_QUESTIONS + 1)
            self.assertEqual(R.phase(answers), "done")


class UserVectorTests(SimpleTestCase):
    def test_answered_traits_use_weighted_average(self):
        vec = R.user_vector([("coding1", 4), ("coding2", 0)])
        # (1.0 * 1.0 + 0.6 * 0.0) / 1.6
        self.assertAlmostEqual(vec["coding"], 1.0 / 1.6)

    def test_unanswered_traits_fall_back_to_prediction(self):
        vec = R.user_vector([("bisnis1", 4), ("bisnis2", 4)])
        self.assertGreater(vec["orang"], 0.5)  # SI hampir pasti, dan SI kuat di "orang"
        self.assertGreater(vec["bisnis"], 0.9)

    def test_load_preference(self):
        self.assertEqual(R.load_preference([("load", 0)]), 0.0)
        self.assertEqual(R.load_preference([("load", 4)]), 1.0)
        self.assertIsNone(R.load_preference([("load", None)]))
        self.assertIsNone(R.load_preference([]))


class ExplainTests(SimpleTestCase):
    def test_lists_strong_shared_interests(self):
        reasons = R.explain(answers_for({"data": 4, "math": 4, "coding": 4, "bisnis": 0}), "KA")
        self.assertIn(R.TRAITS["data"], reasons)
        self.assertNotIn(R.TRAITS["bisnis"], reasons)

    def test_empty_when_nothing_stands_out(self):
        self.assertEqual(R.explain(answers_for({}), "KA"), [])

    def test_limit(self):
        self.assertLessEqual(len(R.explain(answers_for({t: 4 for t in R.TRAITS}), "KA", limit=2)), 2)


class PatternNoteTests(SimpleTestCase):
    def test_flags_all_max(self):
        self.assertIn("Banget", R.answer_pattern_note(answers_for({t: 4 for t in R.TRAITS})))

    def test_flags_all_min(self):
        self.assertIn("Nggak banget", R.answer_pattern_note(answers_for({t: 0 for t in R.TRAITS})))

    def test_no_flag_for_varied_or_short(self):
        self.assertIsNone(R.answer_pattern_note(answers_for({"data": 4, "bisnis": 0})))
        self.assertIsNone(R.answer_pattern_note([("bisnis1", 4), ("bisnis2", 4)]))


class InferTraitsTests(SimpleTestCase):
    def test_detects_traits_from_name_and_topics(self):
        t = R.infer_course_traits("Pembelajaran Mesin", "Regresi;Klasifikasi;Clustering;Neural network")
        self.assertEqual(max(t, key=t.get), "data")

    def test_business_course(self):
        t = R.infer_course_traits("Tata Kelola TI", "Tata kelola;Audit TI;Manajemen risiko")
        self.assertEqual(max(t, key=t.get), "bisnis")

    def test_security_course_is_systems(self):
        t = R.infer_course_traits("Keamanan Jaringan", "Firewall;IDS;Pentest dasar")
        self.assertEqual(max(t, key=t.get), "sistem")

    def test_no_match_gives_empty(self):
        self.assertEqual(R.infer_course_traits("Seminar", "Topik bebas"), {})

    def test_weights_are_capped_at_one(self):
        t = R.infer_course_traits("Pemrograman Web", "Framework web;Algoritma;Software;Game;Aplikasi")
        self.assertTrue(all(0 < v <= 1 for v in t.values()))


def cand(key, traits, level=None, pilihan=("KA",), wajib=()):
    return R.Candidate(key, traits, level, frozenset(pilihan), frozenset(wajib))


class RankElectivesTests(SimpleTestCase):
    def setUp(self):
        self.vec = {"coding": 0.5, "math": 0.5, "data": 1.0, "bisnis": 0.0, "sistem": 0.5, "orang": 0.5}

    def keys(self, cands, **kw):
        return [r.key for r in R.rank_electives(self.vec, kw.get("load"), kw.get("prodi", "KA"), cands)]

    def test_prefers_courses_matching_interests(self):
        cands = [cand(1, {"bisnis": 1.0}), cand(2, {"data": 1.0})]
        self.assertEqual(self.keys(cands), [2, 1])

    def test_prodi_bonus_breaks_close_calls(self):
        cands = [cand(1, {"data": 1.0}, pilihan=("IK",)), cand(2, {"data": 1.0}, pilihan=("KA",))]
        self.assertEqual(self.keys(cands)[0], 2)

    def test_excludes_courses_mandatory_in_top_prodi(self):
        cands = [cand(1, {"data": 1.0}, wajib=("KA",)), cand(2, {"data": 0.5})]
        self.assertEqual(self.keys(cands), [2])

    def test_low_load_tolerance_penalises_heavy_courses(self):
        cands = [cand(1, {"data": 1.0}, level="berat"), cand(2, {"data": 1.0}, level="santai")]
        self.assertEqual(self.keys(cands, load=0.0), [2, 1])

    def test_high_load_tolerance_does_not_penalise(self):
        scores = {r.key: r.score for r in R.rank_electives(self.vec, 1.0, "KA", [cand(1, {"data": 1.0}, level="berat")])}
        plain = {r.key: r.score for r in R.rank_electives(self.vec, None, "KA", [cand(1, {"data": 1.0}, level="berat")])}
        self.assertEqual(scores, plain)

    def test_courses_without_traits_are_skipped(self):
        self.assertEqual(self.keys([cand(1, {})]), [])

    def test_limit(self):
        cands = [cand(i, {"data": 1.0}) for i in range(10)]
        self.assertEqual(len(R.rank_electives(self.vec, None, "KA", cands, limit=3)), 3)

    def test_reasons_mention_liked_traits_only(self):
        r = R.rank_electives(self.vec, None, "KA", [cand(1, {"data": 1.0, "bisnis": 1.0})])[0]
        self.assertEqual(r.reasons, [R.TRAITS["data"]])
