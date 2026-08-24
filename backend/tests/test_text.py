from app.text import has_ngram, lemmatise


def test_ngram_matches_a_lightly_inflected_phrase():
    assert has_ngram(lemmatise("Manyetik alanın değeri artar."), lemmatise("manyetik alan"))


def test_single_term_matches_case_suffix():
    assert has_ngram(lemmatise("Akımın değeri yükseldi."), lemmatise("akım"))
