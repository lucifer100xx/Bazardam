import unittest
from tools.record_snapshot import append_snapshot
class TestSnapshot(unittest.TestCase):
    def test_append_preserves_history_and_missing_metadata(self):
        old=[{"date":"2026-12-27","items":{"a":[20,25]}}]
        data={"data_date":"2026-12-28","items":[{"slug":"a","source_date":"2026-12-28","price_low":25,"price_high":30,"unit":"kg"},{"slug":"old","source_date":"2026-12-27","price_low":5,"price_high":10}]}
        out=append_snapshot(data,old)
        self.assertEqual(old,out[:-1])
        self.assertEqual(out[-1]["items"],{"a":[25,30]})
        self.assertEqual(out[-1]["provenance"],{"a":{"unit":"kg"}})
        with self.assertRaises(ValueError):append_snapshot(data,out)
