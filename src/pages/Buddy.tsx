import { Gem, Mascot } from '../components/Mascot'
import { Bar } from '../components/ui'
import { BADGES, buy, canClaim, claim, gems, hasBadge, ITEMS, ownsItem, SLOTS, wear, worn } from '../lib/goals'
import { update, useProgress } from '../lib/store'

const Wallet = ({ n }: { n: number }) => (
  <span className="wallet">
    <Gem />
    <b>{n.toLocaleString('ko-KR')}</b>
    <span className="sr-only">다이아</span>
  </span>
)

export function Buddy() {
  const p = useProgress()
  const on = worn(p)
  const have = gems(p)
  return (
    <>
      <h1>또박이 꾸미기</h1>
      <section className="buddy-stage panel">
        <Mascot items={on} size={210} />
        <div>
          <Wallet n={have} />
          <p>문제 5개마다 다이아 1개, 하루 20문제를 채우면 10개를 더 받아요.</p>
          <a className="go" href="#/badges">
            도전 과제로 더 받기
          </a>
        </div>
      </section>
      {SLOTS.map(([slot, name]) => (
        <section key={slot}>
          <h2>{name}</h2>
          <ul className="shop">
            {ITEMS.filter((x) => x.slot === slot).map((x) => {
              const owned = ownsItem(p, x)
              const wearing = on.includes(x)
              return (
                <li key={x.id} className="panel">
                  <Mascot items={[x]} size={92} />
                  <b>{x.name}</b>
                  {owned ? (
                    <button type="button" className="btn" aria-pressed={wearing} onClick={() => update((s) => wear(s, x))}>
                      {wearing ? '빼기' : '쓰기'}
                    </button>
                  ) : (
                    <button type="button" className="btn" disabled={have < x.price} aria-label={`${x.name} 다이아 ${x.price}개로 사기`} onClick={() => update((s) => buy(s, x))}>
                      <Gem /> {x.price}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}

export function Badges() {
  const p = useProgress()
  const rank = (b: (typeof BADGES)[number]) => (canClaim(p, b) ? 0 : hasBadge(p, b) ? 2 : 1)
  return (
    <>
      <h1>도전 과제</h1>
      <p className="lead">
        이룬 과제는 다이아로 바꿀 수 있어요. 지금 <Wallet n={gems(p)} />
      </p>
      <ul className="list badges">
        {[...BADGES]
          .sort((a, b) => rank(a) - rank(b))
          .map((b) => {
            const n = Math.min(b.goal, b.value(p))
            const done = hasBadge(p, b)
            return (
              <li key={b.id}>
                <div className="name">
                  {b.name}
                  <span className="sub">{b.about}</span>
                  {!done && <Bar value={(n / b.goal) * 100} label={b.name} />}
                </div>
                {done ? (
                  <span className="good">받았어요</span>
                ) : canClaim(p, b) ? (
                  <button type="button" className="btn primary" aria-label={`${b.name} 보상 다이아 ${b.reward}개 받기`} onClick={() => update((s) => claim(s, b))}>
                    <Gem /> {b.reward} 받기
                  </button>
                ) : (
                  <span className="state">
                    <span>
                      {n.toLocaleString('ko-KR')} / {b.goal.toLocaleString('ko-KR')}
                    </span>
                    <span className="chip">
                      <Gem /> {b.reward}
                    </span>
                  </span>
                )}
              </li>
            )
          })}
      </ul>
    </>
  )
}
