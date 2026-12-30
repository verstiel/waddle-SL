// Email sign-in and saved progress, kept in Neon. The database rules are in database.sql.
const ACCOUNT = (() => {
  // Public addresses. The database rules are what protect the data.
  const AUTH = 'https://ep-misty-mud-br1t3k0d.neonauth.c-6.ap-southeast-1.aws.neon.tech/neondb/auth';
  const DATA = 'https://ep-misty-mud-br1t3k0d.apirest.c-6.ap-southeast-1.aws.neon.tech/neondb/rest/v1';

  async function call(url, { method = 'GET', body, headers } = {}) {
    let answer;
    try {
      answer = await fetch(url, {
        method, cache: 'no-store',
        credentials: url.startsWith(AUTH) ? 'include' : 'omit', // sign-in lives in a cookie on Neon's address
        headers: { ...(body && { 'Content-Type': 'application/json' }), ...headers },
        body: body && JSON.stringify(body),
      });
    } catch { throw Error('No connection. Check the internet and try again.'); }
    const text = await answer.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* handled below */ }
    if (!answer.ok) throw Object.assign(Error(data?.code === 'INVALID_OTP' ? 'That code is wrong or too old. Check it or send a new one.' : data?.message || 'Something went wrong. Try again.'), { unknownPerson: data?.message === 'Sign in first.' || data?.code === '42501' || data?.code === '23502' });
    return { data, token: answer.headers.get('set-auth-jwt') };
  }

  // Neon now and then runs a request without passing on who is signed in. Nothing is read or changed
  // when that happens, so it is safe to try again. The reason is in database.sql.
  async function ask(who, path, options) {
    for (let tries = 1; ; tries++) {
      try { return (await call(`${DATA}/${path}`, { ...options, method: 'POST', headers: { ...who.headers, ...options.headers } })).data; }
      catch (problem) {
        if (!problem.unknownPerson) throw problem;
        if (tries === 4) throw Error('Something went wrong. Try again.');
        await new Promise(done => setTimeout(done, 300 * tries));
      }
    }
  }

  // Who is signed in, with the short-lived pass the database asks for. Null when signed out.
  async function session() {
    const { data, token } = await call(`${AUTH}/get-session`);
    return data?.user && token ? { id: data.user.id, email: data.user.email, headers: { Authorization: `Bearer ${token}` } } : null;
  }

  return {
    session,
    sendCode: email => call(`${AUTH}/email-otp/send-verification-otp`, { method: 'POST', body: { email, type: 'sign-in' } }),
    enterCode: (email, otp) => call(`${AUTH}/sign-in/email-otp`, { method: 'POST', body: { email, otp } }),
    signOut: () => call(`${AUTH}/sign-out`, { method: 'POST', body: {} }),
    load: who => ask(who, 'rpc/get_lessons', { body: {} }),
    add: (who, list) => ask(who, 'lesson_log', {
      body: list.map(e => ({ id: e.id, day: e.day, lesson: e.lesson, right_count: e.right | 0, total: e.total | 0 })),
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' } }),
    // Friend streak. The database works out who is asking from the sign-in. See friend-streak.sql.
    streak: (who, name, body = {}) => ask(who, `rpc/${name}`, { body }),
    eraseAll: who => ask(who, 'rpc/erase_lessons', { body: {} }),
  };
})();
