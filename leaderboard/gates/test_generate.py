"""Run with python3 -B test_generate.py from this directory."""
import unittest

from generate import gate_codes


class GateLabels(unittest.TestCase):
    def test_explicit_labels(self):
        for raw, labels in (
            (' Gate 001 ', ['001']),
            ('Puerta/Gate 106 A', ['106A']),
            ('搭乗口3', ['3']),
            ('B 18C', ['B18C']),
            ('B1 (American)', ['B1']),
            ('C-1a', ['C-1A']),
            ('a04/B05', ['A04', 'B05']),
            ('C25 C27 D25 D27', ['C25', 'C27', 'D25', 'D27']),
            ('H18,H18', ['H18']),
            ('Gates 62-68', ['62', '68']),
            ('B15-B16-B17', ['B15', 'B16', 'B17']),
        ):
            with self.subTest(raw=raw):
                self.assertEqual(gate_codes(raw), labels)

    def test_unsupported(self):
        for raw in ('', '?', 'Gate', 'A5/6', 'F/G61', 'A1-4', 'Bay 3', 'Cargo C8',
                    'Crash Gate 1', 'Check-in B', 'Security', 'Position 2'):
            with self.subTest(raw=raw):
                self.assertEqual(gate_codes(raw), [])


if __name__ == '__main__':
    unittest.main()
