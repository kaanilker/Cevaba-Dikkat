"""Small, replaceable Turkish normalisation and n-gram matching layer.

The v1 fallback applies a conservative suffix normalisation so the application
remains local and easy to run.  It deliberately keeps this adapter isolated:
it can be replaced by a Zemberek service without changing scoring code.
"""
import re
import unicodedata

TOKEN_RE = re.compile(r"[a-zçğıöşü]+", re.IGNORECASE)
SENTENCE_RE = re.compile(r"(?<=[.!?])\s+|\n+")

# Ordered longest-first. These are intentionally modest heuristics, not a claim
# of full Turkish morphological analysis.
COMMON_SUFFIXES = (
    "lerinizden", "larımızdan", "lerimizden", "larınızdan",
    "lerinin", "larının", "larımız", "lerimiz", "lerden", "lardan",
    "lerin", "ların", "leri", "ları", "leri", "ları", "inden", "ından",
    "undan", "ünden", "ının", "inin", "unun", "ünün", "ın", "in",
    "un", "ün", "dan", "den", "tan", "ten", "nda", "nde", "na",
    "ne", "ya", "ye", "ı", "i", "u", "ü",
)


def normalise(text: str) -> str:
    return unicodedata.normalize("NFC", text).lower().replace("i̇", "i")


def light_lemma(token: str) -> str:
    """Return a deterministic lightweight stem/lemma approximation."""
    token = normalise(token)
    for suffix in COMMON_SUFFIXES:
        if token.endswith(suffix) and len(token) - len(suffix) >= 3:
            return token[: -len(suffix)]
    return token


def lemmatise(text: str) -> list[str]:
    return [light_lemma(token) for token in TOKEN_RE.findall(normalise(text))]


def has_ngram(tokens: list[str], target: list[str]) -> bool:
    size = len(target)
    return any(tokens[index : index + size] == target for index in range(len(tokens) - size + 1))


def split_sentences(text: str) -> list[str]:
    """Split conservatively while preserving Turkish student wording."""
    return [part.strip() for part in SENTENCE_RE.split(text.strip()) if lemmatise(part)]


def needs_previous_context(sentence: str) -> bool:
    """Detect short anaphoric continuations that are weak in isolation."""
    words = lemmatise(sentence)
    return bool(words) and (
        len(words) <= 4
        or words[0] in {"bu", "bunun", "böylece", "dolayısıyla", "çünkü", "nedenle", "sonuçta"}
    )
