/*
|--------------------------------------------------------------------------
| Define HTTP limiters
|--------------------------------------------------------------------------
|
| The "limiter.define" method creates an HTTP middleware to apply rate
| limits on a route or a group of routes.
|
*/

import limiter from '@adonisjs/limiter/services/main'

/** All auth endpoints together, per IP. */
export const authThrottle = limiter.define('auth', () => {
  return limiter.allowRequests(30).every('1 minute')
})

/**
 * Password guessing, per IP and email. The IP is part of the key on purpose: with the email alone
 * anyone could lock another person out of their account.
 */
export const loginThrottle = limiter.define('login', ({ request }) => {
  const email = String(request.input('email', '')).toLowerCase().slice(0, 150)
  return limiter.allowRequests(5).every('1 minute').usingKey(`${request.ip()}_${email}`)
})
