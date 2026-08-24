import unittest

from app import main
from app.model import NliAnalysis
from app.schemas import AnswerCreate, AnswersCreate, AssessmentCreate, TermCreate


class EvaluationFlowTests(unittest.TestCase):
    def setUp(self):
        main.assessments.clear()
        self.original_mlm = main.mlm_quality_service.score
        self.original_acceptability = main.acceptability_service.score
        self.original_nli = main.nli_service.compare
        main.mlm_quality_service.score = lambda sentence: (0.01, None) if "mavi" in sentence else (12.0, None)
        main.acceptability_service.score = lambda question, sentence: (10.0, None) if "mavi" in sentence else (90.0, None)

        def compare(correct_answer, hypothesis):
            if "artar" in hypothesis:
                return NliAnalysis("çelişki", 0.95, {"doğrulama": 0.03, "nötr": 0.02, "çelişki": 0.95}, -0.95, "nli")
            if "azalır" in hypothesis:
                return NliAnalysis("doğrulama", 0.96, {"doğrulama": 0.96, "nötr": 0.03, "çelişki": 0.01}, 0.96, "nli")
            return NliAnalysis("nötr", 0.80, {"doğrulama": 0.10, "nötr": 0.80, "çelişki": 0.10}, 0.0, "nli")

        main.nli_service.compare = compare

    def tearDown(self):
        main.mlm_quality_service.score = self.original_mlm
        main.acceptability_service.score = self.original_acceptability
        main.nli_service.compare = self.original_nli
        main.assessments.clear()

    def test_correct_neutral_contradictory_and_eliminated_sentences_are_distinguished(self):
        assessment = main.create_assessment(AssessmentCreate(
            title="Ohm", topic="Fizik", question="Direnç artınca akım ne olur?",
            correct_answer="Sabit gerilimde direnç arttığında akım azalır.",
        ))
        main.add_term(assessment["id"], TermCreate(text="direnç", importance_label="çok önemli"))
        main.add_term(assessment["id"], TermCreate(text="akım", importance_label="çok önemli"))
        main.add_answers(assessment["id"], AnswersCreate(answers=[
            AnswerCreate(student_name="Doğru", answer="Direnç arttığında akım azalır."),
            AnswerCreate(student_name="Nötr", answer="Direnç devrede önemlidir."),
            AnswerCreate(student_name="Yanlış", answer="Direnç arttığında akım artar."),
            AnswerCreate(student_name="Anlamsız", answer="mavi masa hızlı"),
        ]))

        results = main.evaluate(assessment["id"])
        by_name = {result["student_name"]: result for result in results}
        self.assertGreater(by_name["Doğru"]["final_score"], by_name["Nötr"]["final_score"])
        self.assertEqual(by_name["Yanlış"]["contextual_score"], -95.0)
        self.assertEqual(by_name["Yanlış"]["final_score"], 0.0)
        self.assertTrue(by_name["Anlamsız"]["sentence_results"][0]["eliminated"])
        self.assertTrue(by_name["Anlamsız"]["excluded_from_ranking"])
        self.assertEqual(by_name["Anlamsız"]["final_score"], 0.0)
        self.assertEqual(by_name["Nötr"]["contextual_score"], 0.0)
