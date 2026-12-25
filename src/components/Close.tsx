/** The meaning is right, but the question is about another word. Not a mistake: the learner tries again. */
export function Close({ said, answer }: { said: string; answer: string }) {
  return (
    // A new key replays the animation for every other synonym.
    <div key={said} className="close-call" role="status">
      <p>
        <b>뜻은 맞아요!</b>
      </p>
      <p>
        <b lang="en">{said}</b>도 같은 뜻으로 써요. 그런데 지금 원하는 답은 <b lang="en">{answer[0]}</b>로 시작하는 {answer.replace(/[^A-Za-z]/g, '').length}글자 단어예요.
      </p>
    </div>
  )
}
