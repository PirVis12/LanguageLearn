import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { AccountPage } from './AccountPage'

const PASSWORD = 'correct horse battery'
const server = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>()

/** Answers in order for each address, and repeats the last one. */
function answers(plan: Record<string, Response[]>) {
  server.mockImplementation((path, init) => {
    const queue = plan[`${init?.method ?? 'GET'} ${path}`] ?? []
    const next = queue.length > 1 ? queue.shift() : queue[0]
    return next ? Promise.resolve(next.clone()) : Promise.reject(new Error(`Unexpected ${path}`))
  })
}

const account = (username: string | null) => Response.json({ username })
const status = (code: number, headers = {}) =>
  new Response(code === 204 ? null : '{}', { status: code, headers })

beforeEach(() => {
  server.mockReset()
  vi.stubGlobal('fetch', server)
  document.cookie = 'XSRF-TOKEN=token-1'
})

async function fillIn(username: string, password: string, button: string) {
  await userEvent.type(await screen.findByLabelText('Username'), username)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: button }))
}

it('logs in, sends the token, and logs out again', async () => {
  answers({
    'GET /api/account': [account(null), account('parent')],
    'POST /api/login': [status(204)],
    'GET /api/children': [Response.json([])],
    'POST /api/logout': [status(204)],
  })
  render(<AccountPage />)
  await fillIn('Parent', PASSWORD, 'Log in')

  expect(await screen.findByText('parent')).toBeInTheDocument()
  const login = server.mock.calls.find(([path]) => path === '/api/login')?.[1]
  expect(new Headers(login?.headers).get('X-XSRF-TOKEN')).toBe('token-1')

  await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toHaveFocus()
})

it('warns about stars that are not sent, also before the children are on the screen', async () => {
  const stars = { read: { 'food-1': { stars: 3, finishedOn: '2026-01-02' } } }
  localStorage.setItem('languagelearn.child.1', JSON.stringify({ unsent: stars }))
  answers({
    'GET /api/account': [account('parent')],
    'GET /api/children': [Response.json([{ id: 1, nickname: 'Sunny', animal: 'owl' }])],
    'POST /api/children/1/results': [status(500)],
    'POST /api/logout': [status(204)],
  })
  // Without the provider, the list of children stays empty, as before it has loaded.
  render(<AccountPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

  expect(await screen.findByText(/not saved on the account yet/)).toBeInTheDocument()
  expect(server.mock.calls.map(([path]) => path)).not.toContain('/api/logout')
  await userEvent.click(screen.getByRole('button', { name: 'Log out anyway' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  expect(localStorage.getItem('languagelearn.child.1')).toBeNull()
})

it('explains the rules for a new account before anything is sent', async () => {
  answers({ 'GET /api/account': [account(null)] })
  render(<AccountPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
  await fillIn('parent', 'too short', 'Create an account')

  expect(screen.getByRole('alert')).toHaveTextContent('at least 12 characters')
  expect(server).toHaveBeenCalledTimes(1)
})

it.each([
  [401, {}, 'Wrong username or password.'],
  [429, { 'Retry-After': '90' }, 'Try again in 2 min.'],
  [500, {}, 'Oops, something went wrong.'],
])('a login that fails with %i is explained', async (code, headers, text) => {
  answers({
    'GET /api/account': [account(null)],
    'POST /api/login': [status(code, headers)],
  })
  render(<AccountPage />)
  await fillIn('parent', PASSWORD, 'Log in')

  expect(await screen.findByText(new RegExp(text))).toBeInTheDocument()
  expect(screen.getByLabelText('Username')).toHaveValue('parent')
})

it('a new account that cannot log in yet goes on to the login, and is not created again', async () => {
  answers({
    'GET /api/account': [account(null)],
    'POST /api/account': [status(201)],
    'POST /api/login': [status(500)],
  })
  render(<AccountPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
  await fillIn('parent', PASSWORD, 'Create an account')

  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('Oops')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
  const created = server.mock.calls.filter(
    ([path, init]) => path === '/api/account' && init?.method === 'POST',
  )
  expect(created).toHaveLength(1)
  expect(screen.getByLabelText('Username')).toHaveValue('parent')
})

it('says so when the username is taken', async () => {
  answers({ 'GET /api/account': [account(null)], 'POST /api/account': [status(409)] })
  render(<AccountPage />)
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
  await fillIn('parent', PASSWORD, 'Create an account')

  expect(await screen.findByText('The username is taken. Choose another one.')).toBeInTheDocument()
})
