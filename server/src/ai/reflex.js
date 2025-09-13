function analyzeSentiment(text) {
  if (!text) return 'Neutral';
  const t = text.toLowerCase();
  const negativeHits = [
    'worried','confused','pain','hurts','dizzy','anxious','sad','angry','stress','stressed','uneasy','discomfort','bleeding'
  ].filter(w => t.includes(w)).length;
  const positiveHits = ['fine','okay','good','better','no issue','alright'].filter(w => t.includes(w)).length;
  if (negativeHits >= 2 && negativeHits > positiveHits) return 'Negative';
  if (positiveHits >= 2 && positiveHits > negativeHits) return 'Positive';
  return 'Neutral';
}

function detectSignals(text) {
  const t = (text || '').toLowerCase();
  return {
    diabetes: /(diabetes|sugar|मधुमेह)/i.test(text || ''),
    surgery: /(surgery|operation|hospital|admitted|सर्जरी|ऑपरेशन)/i.test(text || ''),
    bp: /(blood pressure|bp|hypertension|हाई बीपी|उच्च रक्तचाप)/i.test(text || ''),
    chest: /(chest|छाती).*?(pain|discomfort|दर्द)/i.test(t),
    smoke: /(smok|chew.*tobacco|तमाकू|गुटका)/i.test(t),
    alcohol: /(alcohol|drink|शराब)/i.test(t)
  };
}

function generateHeuristicSuggestions(transcript) {
  const lastText = (transcript || []).slice(-12).map(e => e.text).join(' \n ');
  const signals = detectSignals(lastText);
  const out = [];
  const push = (text, type, reason) => out.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2,8)}`, text, type, reason, status: 'proposed' });

  if (signals.diabetes) {
    push('How long have you had diabetes, and are you on any medications?', 'open', 'diabetes');
    push('Have you had any recent HbA1c tests? If yes, what was the value?', 'open', 'diabetes');
  }
  if (signals.bp) {
    push('Since when have you had high blood pressure, and what medicines do you take?', 'open', 'bp');
  }
  if (signals.surgery) {
    push('When was the surgery and how many days were you hospitalized?', 'open', 'surgery');
    push('Were there any post-surgery complications?', 'binary', 'surgery');
  }
  if (signals.chest) {
    push('On a scale of 1-10, how severe is the chest discomfort?', 'scale', 'chest');
  }
  if (signals.smoke) {
    push('How frequently do you use tobacco products? (daily / weekly / rarely)', 'open', 'lifestyle');
  }
  if (signals.alcohol) {
    push('How often do you consume alcohol? (daily / weekly / rarely)', 'open', 'lifestyle');
  }

  if (out.length < 3) {
    push('Are you currently taking any prescribed medications? Please specify names and dosages.', 'open', 'general');
  }
  if (out.length < 3) {
    push('Have you had any hospitalizations or surgeries in the past 5 years?', 'binary', 'general');
  }
  if (out.length < 3) {
    push('Do you have any current symptoms that are awaiting a doctor consultation?', 'open', 'general');
  }

  const sentiment = analyzeSentiment(lastText);
  return { suggestions: out.slice(0, 5), sentiment };
}

module.exports = { analyzeSentiment, detectSignals, generateHeuristicSuggestions };
