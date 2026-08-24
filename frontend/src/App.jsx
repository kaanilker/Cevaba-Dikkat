import { useMemo, useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { api } from './api'
import logo from './assets/cevaba-dikkat-logo.png'

const INITIAL_TERMS = [
  { text: 'direnç', importance_label: 'çok önemli' },
  { text: 'akım', importance_label: 'çok önemli' },
  { text: 'gerilim', importance_label: 'önemli' },
  { text: 'Ohm yasası', importance_label: 'önemli' },
]

const INITIAL_ANSWERS = [
  { student_name: 'Öğrenci A', answer: 'Sabit gerilim altında direnç arttığında akım azalır. Bu ilişki Ohm yasası ile açıklanır.' },
  { student_name: 'Öğrenci B', answer: 'Direnç ve akım bir devrede önemlidir. Gerilim sabit kalabilir.' },
  { student_name: 'Öğrenci C', answer: 'Sabit gerilimde direnç artınca akım artar.' },
]

const WEIGHT_LABEL = { 'az önemli': '0.33', 'önemli': '0.66', 'çok önemli': '1.00' }

function Field({ label, children, hint }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>{children}{hint && <span className="mt-1.5 block text-xs leading-5 text-slate-500">{hint}</span>}</label>
}

function LabelBadge({ label }) {
  const classes = label === 'doğrulama' ? 'bg-teal-100 text-teal-800' : label === 'çelişki' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${classes}`}>{label}</span>
}

function ResultCard({ result, rank, active, onSelect }) {
  const nliTone = result.contextual_score < 0 ? 'text-red-700' : 'text-teal-700'
  const score = Math.max(0, Math.min(100, result.final_score))
  return <button type="button" aria-pressed={active} onClick={onSelect} className={`group relative w-full overflow-hidden rounded-2xl border p-4 text-left transition-all ${active ? 'border-teal bg-teal-50 shadow-lg shadow-teal/10 ring-1 ring-teal/20' : 'border-slate-200 bg-white hover:border-teal/40 hover:shadow-md'}`}>
    {active && <span className="absolute inset-y-0 left-0 w-1 bg-teal" />}
    <div className="flex items-center gap-3">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg font-mono text-sm font-bold ${active ? 'bg-teal text-white' : 'bg-mist text-teal'}`}>{String(rank).padStart(2, '0')}</span>
      <div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink">{result.student_name}</p><p className="mt-0.5 text-xs text-slate-500">Puan ayrıntılarını incele</p></div>
      <div className="score-orb" style={{ '--score': `${score * 3.6}deg` }}><span>{result.final_score.toFixed(0)}</span></div>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
      <span className="text-slate-500">Terim <strong className="float-right font-semibold text-slate-700">{result.terminology_score.toFixed(1)}</strong></span>
      <span className="border-l border-slate-100 pl-3 text-slate-500">Anlam <strong className={`float-right font-semibold ${nliTone}`}>{result.contextual_score.toFixed(1)}</strong></span>
    </div>
  </button>
}

function ExcludedResultCard({ result, active, onSelect }) {
  return <button type="button" onClick={onSelect} className={`flex w-full items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left transition ${active ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white hover:border-red-200'}`}><div><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">{result.student_name}</span><span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">Sıralama dışı</span></div><p className="mt-1 text-sm text-slate-500">{result.exclusion_reason}</p></div><span className="shrink-0 text-sm font-medium text-slate-500">İncele →</span></button>
}

function ScoreSummary({ label, value, note, tone = 'light' }) {
  const valueClass = tone === 'negative' ? 'text-red-300' : tone === 'final' ? 'text-amber-300' : 'text-white'
  return <div className="border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"><p className="text-xs font-semibold uppercase tracking-[.14em] text-slate-400">{label}</p><p className={`mt-2 font-serif text-4xl font-bold ${valueClass}`}>{value?.toFixed?.(1) ?? '—'}</p><p className="mt-1 text-xs text-slate-400">{note}</p></div>
}

function ResultMetric({ label, value, detail, tone = 'default' }) {
  const tones = {
    default: 'border-slate-200 bg-white text-ink',
    teal: 'border-teal-100 bg-teal-50 text-teal-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
  }
  return <div className={`rounded-2xl border p-4 ${tones[tone]}`}><p className="text-[11px] font-semibold uppercase tracking-[.12em] text-slate-500">{label}</p><p className="mt-1 font-serif text-3xl font-bold">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>
}

function ProbabilityBars({ nli }) {
  if (!nli) return null
  const series = [
    { key: 'doğrulama', label: 'Doğrulama', tone: 'bg-teal' },
    { key: 'nötr', label: 'Nötr', tone: 'bg-slate-400' },
    { key: 'çelişki', label: 'Çelişki', tone: 'bg-red-500' },
  ]
  return <div className="space-y-3">{series.map((bar) => { const value = nli.probabilities[bar.key] * 100; return <div key={bar.key}><div className="mb-1.5 flex justify-between text-xs font-medium text-slate-500"><span>{bar.label}</span><span>%{value.toFixed(1)}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full ${bar.tone}`} style={{ width: `${value}%` }} /></div></div> })}</div>
}

function DetailPanel({ result }) {
  if (!result) return null
  return <section className="space-y-6">
    <div className="overflow-hidden rounded-3xl bg-ink text-white shadow-panel"><div className="grid gap-6 px-6 py-7 sm:px-8 lg:grid-cols-[1fr_repeat(3,130px)] lg:items-center">
      <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#9edbd7]">Seçili öğrenci</p><h3 className="mt-2 font-serif text-4xl font-bold">{result.student_name}</h3>{result.excluded_from_ranking ? <p className="mt-3 inline-flex rounded-full bg-red-500/15 px-3 py-1.5 text-sm font-medium text-red-200">Sıralama dışı · {result.exclusion_reason}</p> : <p className="mt-3 text-sm text-slate-400">Aşağıda puanı oluşturan bütün sinyalleri inceleyebilirsiniz.</p>}</div>
      <ScoreSummary label="Terminoloji" value={result.terminology_score} note="Terim kapsamı" />
      <ScoreSummary label="NLI etkisi" value={result.contextual_score} note="Doğru cevapla uyum" tone={result.contextual_score < 0 ? 'negative' : 'light'} />
      <ScoreSummary label="Final puan" value={result.final_score} note={result.excluded_from_ranking ? 'Sıralamaya alınmadı' : 'Genel sonuç'} tone="final" />
    </div></div>

    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-7"><div className="mb-6"><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">Cevap karşılaştırması</p><h4 className="mt-2 font-serif text-2xl font-bold text-ink">Söylenen ve beklenen</h4></div><div className="grid gap-4 xl:grid-cols-2"><div className="rounded-2xl bg-mist p-5"><p className="mb-3 text-xs font-semibold uppercase tracking-wide text-teal-800">Öğrenci cevabı</p><p className="text-sm leading-7 text-slate-700">{result.answer}</p></div><div className="rounded-2xl border border-slate-200 p-5"><p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Öğretmenin doğru cevabı</p><p className="text-sm leading-7 text-slate-700">{result.correct_answer}</p></div></div></section>

    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">Terim kapsamı</p><h4 className="mt-2 font-serif text-2xl font-bold text-ink">Terminoloji görünümü</h4></div><p className="text-sm text-slate-500">Bulunan {result.matched_terms.length} · Eksik {result.missing_terms.length}</p></div><div className="mt-8 grid gap-8 lg:grid-cols-2"><div><p className="mb-4 text-sm font-semibold text-teal-800">Bulunan terimler</p><div className="flex flex-wrap gap-2">{result.matched_terms.length ? result.matched_terms.map((term) => <span key={term.id} className="rounded-full bg-teal-50 px-3 py-1.5 text-sm text-teal-800">✓ {term.text} · {term.weight.toFixed(2)}</span>) : <span className="text-sm text-slate-500">Bulunan terim yok.</span>}</div></div><div className="border-t border-slate-100 pt-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"><p className="mb-4 text-sm font-semibold text-slate-700">Bulunmayan terimler</p><div className="flex flex-wrap gap-2">{result.missing_terms.length ? result.missing_terms.map((term) => <span key={term.id} className="rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">— {term.text} · {term.weight.toFixed(2)}</span>) : <span className="text-sm text-slate-500">Tüm terimler bulundu.</span>}</div></div></div></section>

    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">Cümle analizi</p><h4 className="mt-2 font-serif text-2xl font-bold text-ink">Kalite ve anlam ilişkisi</h4><p className="mt-2 text-sm leading-6 text-slate-500">Her cümlenin kalite sinyalleri ile NLI olasılıkları aynı kartta gösterilir.</p></div><div className="mt-8 space-y-6">{result.sentence_results.map((item) => <article key={item.index} className={`overflow-hidden rounded-2xl border ${item.eliminated ? 'border-red-200 bg-red-50/30' : 'border-slate-200'}`}><div className="p-6 sm:p-7"><div className="flex items-start gap-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-mist font-mono text-sm font-semibold text-teal">{item.index}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-3"><p className="max-w-3xl text-lg font-medium leading-8 text-ink">{item.sentence}</p>{item.eliminated ? <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">NLI’a gönderilmedi</span> : item.nli && <LabelBadge label={item.nli.label} />}</div>{item.hypothesis !== item.sentence && <p className="mt-3 text-sm leading-6 text-slate-500">Bağlamla değerlendirilen ifade: {item.hypothesis}</p>}</div></div></div><div className="grid border-t border-slate-100 lg:grid-cols-[1fr_1.25fr]"><div className="grid grid-cols-3 gap-3 bg-slate-50/70 p-6"><div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">MLM</p><p className="mt-1 text-lg font-semibold text-ink">{item.mlm_score == null ? '—' : `%${item.mlm_score.toFixed(3)}`}</p></div><div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Kabul</p><p className="mt-1 text-lg font-semibold text-ink">{item.acceptability_score == null ? '—' : `%${item.acceptability_score.toFixed(1)}`}</p></div><div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">NLI etkisi</p><p className={`mt-1 text-lg font-semibold ${item.nli?.signed_effect < 0 ? 'text-red-700' : 'text-teal-700'}`}>{item.nli ? (item.nli.signed_effect * 100).toFixed(1) : '—'}</p></div></div><div className="border-t border-slate-100 p-6 lg:border-l lg:border-t-0"><ProbabilityBars nli={item.nli} />{!item.nli && <p className="text-sm leading-6 text-slate-500">Kalite kapısını geçemediği için anlam ilişkisi hesaplanmadı.</p>}</div></div>{(item.quality_note || item.nli?.note) && <div className="border-t border-amber-100 bg-amber-50 px-6 py-3 text-sm text-amber-800">{item.quality_note || item.nli.note}</div>}</article>)}</div></section>
  </section>
}

function EvaluationPage() {
  const [assessment, setAssessment] = useState({ title: 'Ohm Yasası – Öğrenci Seçimi', topic: 'Elektromanyetizma', question: 'Sabit gerilim altında bir devrede direnç arttığında akım nasıl değişir? Açıklayınız.', correct_answer: 'Sabit gerilim altında direnç arttığında akım azalır. Bu ilişki Ohm yasası ile açıklanır.' })
  const [terms, setTerms] = useState(INITIAL_TERMS)
  const [answers, setAnswers] = useState(INITIAL_ANSWERS)
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('ready')
  const [message, setMessage] = useState('Örnek verileri değiştirebilir veya doğrudan değerlendirebilirsiniz.')
  const totalWeight = useMemo(() => terms.reduce((sum, term) => sum + Number(WEIGHT_LABEL[term.importance_label]), 0), [terms])
  const updateTerm = (index, key, value) => setTerms((items) => items.map((item, i) => i === index ? { ...item, [key]: value } : item))
  const updateAnswer = (index, key, value) => setAnswers((items) => items.map((item, i) => i === index ? { ...item, [key]: value } : item))
  const rankedResults = results.filter((result) => !result.excluded_from_ranking)
  const excludedResults = results.filter((result) => result.excluded_from_ranking)
  const averageScore = rankedResults.length ? rankedResults.reduce((sum, result) => sum + result.final_score, 0) / rankedResults.length : 0

  async function runEvaluation() {
    setStatus('loading'); setMessage('Cümle kalitesi ve NLI analizi hazırlanıyor; modeller ilk açılışta yüklenebilir.'); setResults([]); setSelected(null)
    try {
      const created = await api.createAssessment(assessment)
      await Promise.all(terms.filter((term) => term.text.trim()).map((term) => api.addTerm(created.id, term)))
      await api.addAnswers(created.id, answers.filter((answer) => answer.student_name.trim() && answer.answer.trim()))
      const analysed = await api.evaluate(created.id)
      setResults(analysed); setSelected(analysed[0] || null); setStatus('done')
      setMessage(`${analysed.length} cevap final skora göre sıralandı.`)
    } catch (error) { setStatus('error'); setMessage(error.message.includes('fetch') ? 'Backend’e ulaşılamadı. FastAPI sunucusunu başlatın.' : error.message) }
  }

  return <main className="mx-auto max-w-7xl space-y-6 px-5 py-8 lg:px-8">
    <section className="rounded-2xl bg-ink px-6 py-7 text-white shadow-panel"><p className="text-sm font-semibold text-[#9edbd7]">YENİ DEĞERLENDİRME</p><h2 className="mt-2 max-w-2xl font-serif text-3xl font-semibold leading-tight">Bilimsel cevapları, cümle cümle gerekçesiyle sıralayın.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Terim kapsamı aynı formülle hesaplanır. Anlamsız cümleler elenir; kalan cümleler öğretmenin doğru cevabıyla NLI üzerinden karşılaştırılır.</p></section>
    <section className="panel"><div className="section-heading"><span className="step">01</span><div><h3>Değerlendirme bilgileri</h3><p>Soru kalite denetimine, doğru cevap ise NLI öncülüne bağlam verir.</p></div></div><div className="mt-5 grid gap-4 md:grid-cols-2"><Field label="Değerlendirme adı"><input value={assessment.title} onChange={(e) => setAssessment({ ...assessment, title: e.target.value })} /></Field><Field label="Konu"><input value={assessment.topic} onChange={(e) => setAssessment({ ...assessment, topic: e.target.value })} /></Field><div className="md:col-span-2"><Field label="Açık uçlu soru"><textarea rows="3" value={assessment.question} onChange={(e) => setAssessment({ ...assessment, question: e.target.value })} /></Field></div><div className="md:col-span-2"><Field label="Öğretmenin doğru cevabı" hint="NLI bu cevabı öncül, öğrencinin her geçerli cümlesini hipotez kabul eder."><textarea rows="3" value={assessment.correct_answer} onChange={(e) => setAssessment({ ...assessment, correct_answer: e.target.value })} /></Field></div></div></section>
    <section className="panel"><div className="section-heading"><span className="step">02</span><div><h3>Terim rubriği</h3><p>Terimler lemma + n-gram ile aranır. Toplam ağırlık: {totalWeight.toFixed(2)}.</p></div></div><div className="mt-5 space-y-3">{terms.map((term, index) => <div key={index} className="grid gap-2 sm:grid-cols-[1fr_180px_34px]"><input aria-label="Terim" value={term.text} placeholder="Örn. manyetik alan" onChange={(e) => updateTerm(index, 'text', e.target.value)} /><select aria-label="Önem seviyesi" value={term.importance_label} onChange={(e) => updateTerm(index, 'importance_label', e.target.value)}>{Object.entries(WEIGHT_LABEL).map(([label, weight]) => <option key={label} value={label}>{label} · {weight}</option>)}</select><button className="icon-button" title="Terimi sil" onClick={() => setTerms((items) => items.filter((_, i) => i !== index))}>×</button></div>)}</div><button className="secondary-button mt-4" onClick={() => setTerms((items) => [...items, { text: '', importance_label: 'önemli' }])}>+ Terim ekle</button></section>
    <section className="panel"><div className="section-heading"><span className="step">03</span><div><h3>Öğrenci cevapları</h3><p>Her cevap cümlelere ayrılır; geçerli cümleler doğru cevapla ayrı ayrı karşılaştırılır.</p></div></div><div className="mt-5 space-y-4">{answers.map((answer, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="mb-2 flex gap-2"><input className="max-w-[220px]" aria-label="Öğrenci adı" value={answer.student_name} onChange={(e) => updateAnswer(index, 'student_name', e.target.value)} /><button className="ml-auto icon-button" title="Cevabı sil" onClick={() => setAnswers((items) => items.filter((_, i) => i !== index))}>×</button></div><textarea aria-label="Öğrenci cevabı" rows="3" value={answer.answer} onChange={(e) => updateAnswer(index, 'answer', e.target.value)} /></div>)}</div><button className="secondary-button mt-4" onClick={() => setAnswers((items) => [...items, { student_name: `Öğrenci ${String.fromCharCode(65 + items.length)}`, answer: '' }])}>+ Öğrenci cevabı ekle</button></section>
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5"><button className="primary-button" disabled={status === 'loading'} onClick={runEvaluation}>{status === 'loading' ? 'Değerlendiriliyor…' : 'Değerlendir ve sırala →'}</button><p className={`text-sm ${status === 'error' ? 'text-red-700' : 'text-teal-900'}`}>{message}</p></div>
    {results.length > 0 && <section className="mt-16 space-y-6 border-t border-slate-200 pt-10">
      <div className="results-hero">
        <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#9edbd7]">Değerlendirme tamamlandı</p><h3 className="mt-2 font-serif text-3xl font-bold text-white sm:text-4xl">Sonuç merkezi</h3><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Soldan bir öğrenci seçin; tüm gerekçe ve cümle analizi aynı ekranda kalsın.</p></div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3"><ResultMetric label="İncelenen" value={results.length} detail="toplam cevap" tone="default" /><ResultMetric label="Ortalama" value={averageScore.toFixed(1)} detail="final puan" tone="teal" /><ResultMetric label="En yüksek" value={rankedResults[0]?.final_score.toFixed(1) ?? '—'} detail={rankedResults[0]?.student_name ?? 'sıralama yok'} tone="amber" /></div>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[310px_minmax(0,1fr)]">
        <aside className="xl:sticky xl:top-24">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-panel"><div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.12em] text-teal">Genel sıralama</p><h4 className="mt-1 font-serif text-xl font-bold text-ink">Öğrenciler</h4></div><span className="grid h-8 min-w-8 place-items-center rounded-full bg-mist px-2 text-xs font-bold text-teal">{rankedResults.length}</span></div></div><div className="max-h-[calc(100vh-15rem)] space-y-2 overflow-y-auto p-3">{rankedResults.map((result, index) => <ResultCard key={result.student_answer_id} result={result} rank={index + 1} active={selected?.student_answer_id === result.student_answer_id} onSelect={() => setSelected(result)} />)}{!rankedResults.length && <p className="p-3 text-sm leading-6 text-slate-500">Sıralamaya girebilen cevap yok.</p>}</div></div>
          {excludedResults.length > 0 && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50/60 p-3"><p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[.12em] text-red-700">Sıralama dışı · {excludedResults.length}</p><div className="space-y-2">{excludedResults.map((result) => <ExcludedResultCard key={result.student_answer_id} result={result} active={selected?.student_answer_id === result.student_answer_id} onSelect={() => setSelected(result)} />)}</div></div>}
        </aside>
        <div className="min-w-0"><DetailPanel result={selected} /></div>
      </div>
    </section>}
  </main>
}

function AboutPage() {
  return <section className="mx-auto max-w-7xl space-y-8 px-5 py-10 lg:px-8 lg:py-14">
    <div className="about-hero"><div className="relative z-10 max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#9edbd7]">Proje hakkında</p><h2 className="mt-3 font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">Bilimsel cevapları daha adil ve incelenebilir biçimde karşılaştırmak için.</h2><p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">Cevaba Dikkat; açık uçlu öğrenci cevaplarını, bir araştırma projesi ya da görev için öğrenci seçen öğretmene yardımcı olmak üzere sıralar. Anahtar kelime saymakla yetinmez; kullanılan bilimsel terimleri ve cevabın bağlamla ilişkisini ayrı ayrı görünür kılar.</p></div><img className="about-logo" src={logo} alt="Cevaba Dikkat logo işareti" /></div>
    <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]"><section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-panel sm:p-8"><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">Projenin amacı</p><h3 className="mt-2 font-serif text-3xl font-bold text-ink">Öğretmenin kararını destekleyen bir sıralama aracı</h3><p className="mt-4 max-w-3xl leading-7 text-slate-600">Sistem, örneğin elektromanyetizma gibi belirli bir bilim alanındaki cevapları değerlendirir ve öğrencilerin hangi kavramları doğru kullandığını, hangi cümlelerin destekleyici veya çelişkili olduğunu gösterir. Böylece öğretmen adayları daha kısa sürede, gerekçeleriyle birlikte karşılaştırabilir.</p><div className="mt-7 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-mist p-4"><p className="text-sm font-semibold text-ink">Öğretmenin girdisi</p><p className="mt-1 text-sm leading-6 text-slate-600">Soru, beklenen cevap ve önemli terimlerin önem seviyesi.</p></div><div className="rounded-2xl bg-mist p-4"><p className="text-sm font-semibold text-ink">Sistemin çıktısı</p><p className="mt-1 text-sm leading-6 text-slate-600">Açıklanabilir puanlar, gerekçeli öğrenci sıralaması ve cümle analizi.</p></div></div></section><aside className="rounded-3xl bg-teal p-6 text-white shadow-panel sm:p-8"><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal-100">Önemli sınır</p><h3 className="mt-2 font-serif text-3xl font-bold leading-tight">Nihai kararı sistem vermez.</h3><p className="mt-4 text-sm leading-7 text-teal-50">Bu araç mutlak bilimsel doğruluğu kanıtlayan bir hakem değildir. Öğretmenin girdiği doğru cevabı temel alır; sonuçlar, öğretmenin mesleki değerlendirmesini destekleyen bir sinyal olarak okunmalıdır.</p><div className="mt-6 border-t border-white/20 pt-5 text-sm font-medium text-white">Şeffaf destek · Son karar öğretmende</div></aside></div>
    <section><div className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[.14em] text-teal">Nasıl yardımcı olur?</p><h3 className="mt-2 font-serif text-3xl font-bold text-ink">Üç adımda daha somut karşılaştırma</h3></div><div className="mt-6 grid gap-4 md:grid-cols-3"><article className="about-step"><span>01</span><h4>Ölçütleri kurun</h4><p>Öğretmen soru için önemli kavramları seçer; gereksiz ayrıntılı bir rubrik hazırlaması gerekmez.</p></article><article className="about-step"><span>02</span><h4>Cevapları analiz edin</h4><p>Terminoloji kapsamı, cümle kalitesi ve doğru cevapla olan anlam ilişkisi otomatik incelenir.</p></article><article className="about-step"><span>03</span><h4>Gerekçeyle kıyaslayın</h4><p>Her puanın arkasındaki terimleri, olasılıkları ve cümle bazındaki etkileri görün.</p></article></div></section>
  </section>
}

function CalculationsPage() {
  return <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8"><p className="text-sm font-semibold tracking-[.12em] text-teal">YÖNTEM VE HESAPLAMA</p><h2 className="mt-2 font-serif text-3xl font-bold text-ink">Puanın her adımı görünür kalır.</h2><p className="mt-3 max-w-3xl leading-7 text-slate-600">Sistem önce cümlenin makul bir Türkçe yanıt olup olmadığını denetler; ardından doğru cevap ile öğrenci cümlesinin mantıksal ilişkisini inceler. Terminoloji hesabı önceki formülüyle aynen korunur.</p><div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4"><article className="calculation-card"><span>1</span><h3>Kalite kapısı</h3><p>MLM, her sözcüksel tokenı maskeleyerek doğal cümle sinyali üretir. Kabul-edilebilirlik modeli ikinci denetimdir.</p><code>iki sinyal de düşük → ele</code></article><article className="calculation-card"><span>T</span><h3>Terminoloji</h3><p>Öğretmenin seçtiği terimler Türkçe normalizasyon sonrası lemma ve n-gram düzeyinde aranır.</p><code>T = bulunan / toplam × 100</code></article><article className="calculation-card"><span>N</span><h3>NLI etkisi</h3><p>Doğru cevap öncül, öğrenci cümlesi hipotezdir. En yüksek sınıf olasılığı işaretli etkiye dönüşür.</p><code>doğru +p · nötr 0 · çelişki −p</code></article><article className="calculation-card"><span>S</span><h3>Final skor</h3><p>Çelişki etkisi negatif kalır; sonuç 0–100 aralığında gösterilir. Açık çelişki destekleyici cümlelerin üstünü örtemez.</p><code>S = clip(0.30T + 0.70N)</code></article></div><p className="mt-6 max-w-4xl text-sm leading-6 text-slate-500">NLI, öğretmenin doğru cevabını karşılaştırma dayanağı olarak kullanır. Bu yüzden sonuç, öğretmenin girdiği doğru cevabın açıklığı ve kapsamıyla birlikte değerlendirilmelidir.</p></section>
}

function AboutAndCalculationsPage() {
  return <><AboutPage /><div className="border-t border-slate-200 bg-white"><CalculationsPage /></div></>
}

function Header() {
  return <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="relative mx-auto flex max-w-7xl items-center px-5 py-3 lg:px-8"><NavLink to="/" className="flex shrink-0 items-center gap-3"><img className="h-11 w-11 rounded-xl object-contain" src={logo} alt="" /><div><h1 className="font-serif text-xl font-bold text-ink">Cevaba Dikkat</h1><p className="text-xs text-slate-500">Açıklanabilir değerlendirme</p></div></NavLink><nav aria-label="Ana menü" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex"><NavLink end className="nav-link" to="/">Değerlendirme</NavLink><NavLink className="nav-link" to="/hakkinda">Hakkında</NavLink></nav></div></header>
}

export default function App() {
  return <BrowserRouter><div className="min-h-screen bg-[#f7fafb] text-slate-700"><Header /><Routes><Route path="/" element={<EvaluationPage />} /><Route path="/hakkinda" element={<AboutAndCalculationsPage />} /><Route path="/hesaplama" element={<Navigate to="/hakkinda" replace />} /></Routes></div></BrowserRouter>
}
