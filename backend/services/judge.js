import axios from 'axios';

async function scoreSide(topic, text) {
  const { data } = await axios.post(process.env.MODEL_URL, { arguments: text, topic }, { timeout: 120000 });
  if (data?.score == null) throw new Error('Invalid model response - missing persuasiveness score');
  return data;
}

export async function judgeDebate(topic, sideA, sideB) {
  const a = await scoreSide(topic, sideA);
  const b = await scoreSide(topic, sideB);
  const feedback = r => ({
    justification: r.justification || 'No justification provided',
    improvements: r.improvements || 'No improvements suggested'
  });

  return {
    scoreA: a.score,
    scoreB: b.score,
    winner: a.score > b.score ? 'Side A' : b.score > a.score ? 'Side B' : 'Draw',
    feedback: { sideA_feedback: feedback(a), sideB_feedback: feedback(b) }
  };
}
