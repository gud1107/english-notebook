export type Reply = { status: number; body: Record<string, unknown> }

/** Status 0 = no usable answer (offline, or the server is down). */
export async function request(method: string, action: string, body?: unknown): Promise<Reply> {
  const text = body === undefined ? undefined : JSON.stringify(body)
  try {
    const res = await fetch(`/api/${action}`, {
      method,
      headers: text ? { 'content-type': 'application/json' } : undefined,
      body: text,
      // Lets a small save finish while the page is closing.
      keepalive: !!text && text.length < 20_000,
    })
    if (!res.headers.get('content-type')?.includes('json')) return { status: 0, body: {} }
    return { status: res.status, body: await res.json() }
  } catch {
    return { status: 0, body: {} }
  }
}

const ERRORS: Record<string, string> = {
  bad_name: '아이디는 영어 소문자, 숫자, 밑줄(_)로 3~20자까지 쓸 수 있어요.',
  bad_password: '비밀번호는 8자 이상으로 정해 주세요.',
  name_taken: '이미 쓰고 있는 아이디예요. 다른 아이디를 골라 주세요.',
  wrong_login: '아이디나 비밀번호가 맞지 않아요.',
  wrong_password: '비밀번호가 맞지 않아요.',
  too_many: '시도가 너무 많았어요. 잠시 뒤에 다시 해 주세요.',
  signed_out: '로그인이 풀렸어요. 다시 로그인해 주세요.',
  too_many_alarms: '알람은 20개까지 만들 수 있어요. 쓰지 않는 알람을 지워 주세요.',
  bad_nick: '별명은 한글, 영어, 숫자로 2~12자까지 쓸 수 있어요.',
  share_gone: '링크가 만들어진 지 7일이 지났거나 주소가 잘렸어요. 링크를 새로 만들어 주세요.',
  not_found: '이미 지워진 알람이에요. 화면을 새로 고쳐 주세요.',
}
export const messageOf = (r: Reply) =>
  ERRORS[String(r.body.error)] ?? '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.'
