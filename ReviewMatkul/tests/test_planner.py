from unittest import TestCase as SimpleTestCase

from app import planner as plan
from app.planner import PlanItem, Prereq, analyze


def item(id, sks=3, load=2.0, prereqs=(), name=None):
    return PlanItem(id=id, code=f"C{id}", name=name or f"Matkul {id}", sks=sks, load=load, prereqs=tuple(prereqs))


class AnalyzeTests(SimpleTestCase):
    def test_empty_plan(self):
        s = analyze([])
        self.assertEqual(s.total_sks, 0)
        self.assertIsNone(s.level)
        self.assertFalse(s.errors or s.warnings or s.notes)

    def test_total_sks_and_weighted_load(self):
        # (1.0 * 2 + 4.0 * 4) / 6 = 3.0
        s = analyze([item(1, sks=2, load=1.0), item(2, sks=4, load=4.0)])
        self.assertEqual(s.total_sks, 6)
        self.assertAlmostEqual(s.load, 3.0)
        self.assertEqual(s.level, "sedang")

    def test_warns_when_over_sks_limit(self):
        s = analyze([item(i, sks=5, load=2.0) for i in range(5)])  # 25 SKS
        self.assertEqual(s.total_sks, 25)
        self.assertTrue(any("25 SKS" in w for w in s.warnings))

    def test_no_sks_warning_at_limit(self):
        s = analyze([item(i, sks=4, load=2.0) for i in range(6)])  # tepat 24 SKS
        self.assertFalse(any("batas umum" in w for w in s.warnings))

    def test_warns_about_too_many_heavy_courses(self):
        s = analyze([item(1, load=4.5, name="Berat A"), item(2, load=4.0, name="Berat B"), item(3, load=3.8)])
        self.assertTrue(any("matkul berat" in w and "Berat A" in w for w in s.warnings))

    def test_prerequisite_in_same_plan_is_error(self):
        dasar = item(1, name="DDP1")
        lanjut = item(2, name="DDP2", prereqs=[Prereq(1, "C1", "DDP1")])
        s = analyze([dasar, lanjut])
        self.assertEqual(len(s.errors), 1)
        self.assertIn("DDP2", s.errors[0])
        self.assertIn("tidak bisa diambil di semester yang sama", s.errors[0])

    def test_prerequisite_outside_plan_is_note(self):
        lanjut = item(2, name="DDP2", prereqs=[Prereq(1, "C1", "DDP1")])
        s = analyze([lanjut])
        self.assertFalse(s.errors)
        self.assertTrue(any("DDP1" in n for n in s.notes))

    def test_unrated_courses_excluded_from_load(self):
        s = analyze([item(1, sks=3, load=4.0), item(2, sks=3, load=None, name="Baru")])
        self.assertAlmostEqual(s.load, 4.0)
        self.assertEqual([i.name for i in s.unrated], ["Baru"])
        self.assertTrue(any("Baru" in n for n in s.notes))

    def test_all_unrated_has_no_level(self):
        s = analyze([item(1, load=None)])
        self.assertIsNone(s.load)
        self.assertIsNone(s.level)



class SessionHelperTests(SimpleTestCase):
    def test_toggle_adds_and_removes(self):
        s = {}
        self.assertTrue(plan.toggle(s, 5))
        self.assertEqual(s["plan"], [5])
        self.assertFalse(plan.toggle(s, 5))
        self.assertEqual(s["plan"], [])

    def test_add_many_skips_duplicates(self):
        s = {"plan": [1]}
        self.assertEqual(plan.add_many(s, [1, 2, 3]), 2)
        self.assertEqual(s["plan"], [1, 2, 3])

    def test_clear(self):
        s = {"plan": [1, 2]}
        plan.clear(s)
        self.assertEqual(s["plan"], [])

    def test_get_plan_ids_ignores_garbage(self):
        self.assertEqual(plan.get_plan_ids({"plan": [1, "x", None, 2]}), [1, 2])
