from unittest import TestCase

from app.stats import lecturer_breakdown, top_tags, weighted_rating


def rv(overall=4, difficulty=3, workload=3, teaching=None, grading=None, tags="", lecturer=None):
    return {"overall": overall, "difficulty": difficulty, "workload": workload, "teaching": teaching,
            "grading": grading, "tags": tags, "lecturer": {"name": lecturer} if lecturer else None}


class WeightedRatingTests(TestCase):
    def test_none_without_reviews(self):
        self.assertIsNone(weighted_rating(None, 0, 3.5))

    def test_few_reviews_pulled_toward_mean(self):
        self.assertAlmostEqual(weighted_rating(5.0, 1, 3.0, m=3), 3.5)

    def test_many_reviews_approach_own_average(self):
        self.assertGreater(weighted_rating(4.8, 40, 3.0), 4.6)

    def test_one_perfect_review_loses_to_many_great_ones(self):
        self.assertLess(weighted_rating(5.0, 1, 3.5), weighted_rating(4.6, 30, 3.5))


class TopTagsTests(TestCase):
    def test_sorted_by_count_then_name(self):
        reviews = [rv(tags="B,A"), rv(tags="B"), rv(tags="C"), rv(tags="")]
        self.assertEqual(top_tags(reviews), [("B", 2), ("A", 1), ("C", 1)])

    def test_limit_and_missing_tags(self):
        self.assertEqual(len(top_tags([rv(tags=f"T{i}") for i in range(10)], limit=3)), 3)
        self.assertEqual(top_tags([{"overall": 1}]), [])


class LecturerBreakdownTests(TestCase):
    def test_groups_and_sorts_by_review_count(self):
        rows = lecturer_breakdown([
            rv(5, 2, 2, lecturer="Bu Ayu"), rv(3, 5, 5, lecturer="Pak Bima"), rv(4, 2, 3, lecturer="Bu Ayu"), rv(4),
        ])
        self.assertEqual([r["name"] for r in rows], ["Bu Ayu", "Pak Bima"])
        self.assertEqual(rows[0]["summary"].count, 2)
        self.assertAlmostEqual(rows[0]["summary"].overall, 4.5)
        self.assertEqual(rows[1]["level"], "berat")

    def test_empty_without_named_lecturers(self):
        self.assertEqual(lecturer_breakdown([rv(), rv()]), [])
