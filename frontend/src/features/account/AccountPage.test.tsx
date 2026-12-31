import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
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
const stored = Response.json({
  username: 'parent',
  createdAt: '2026-01-02T10:00:00Z',
  logins: [{ since: '2026-01-02T10:00:00Z', lastUsed: '2026-01-02T10:00:00Z' }],
  children: [
    {
      nickname: 'Sunny',
      animal: 'owl',
      results: [
        { track: 'read', lessonId: 'food-1', stars: 3, finishedOn: '2026-01-02' },
        { track: 'write', lessonId: 'food-1', stars: 2, finishedOn: '2026-01-02' },
      ],
      classroom: null,
    },
  ],
  classrooms: [],
})
const loggedIn = {
  'GET /api/account': [account('parent')],
  'GET /api/account/data': [stored],
  'GET /api/children/classrooms': [Response.json([])],
  'GET /api/children': [Response.json([{ id: 1, nickname: 'Sunny', animal: 'owl' }])],
}
const status = (code: number, headers = {}) =>
  new Response(code === 204 ? null : '{}', { status: code, headers })

beforeEach(() => {
  server.mockReset()
  vi.stubGlobal('fetch', server)
  document.cookie = 'XSRF-TOKEN=token-1'
  // jsdom has dialogs, but cannot open them.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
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
    'GET /api/account/data': [stored],
    'GET /api/children/classrooms': [Response.json([])],
    'GET /api/children': [Response.json([])],
    'POST /api/logout': [status(204)],
  })
  render(<AccountPage />, { wrapper: MemoryRouter })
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
    'GET /api/account/data': [stored],
    'GET /api/children/classrooms': [Response.json([])],
    'GET /api/children': [Response.json([{ id: 1, nickname: 'Sunny', animal: 'owl' }])],
    'POST /api/children/1/results': [status(500)],
    'POST /api/logout': [status(204)],
  })
  // Without the provider, the list of children stays empty, as before it has loaded.
  render(<AccountPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

  expect(await screen.findByText(/not saved on the account yet/)).toBeInTheDocument()
  expect(server.mock.calls.map(([path]) => path)).not.toContain('/api/logout')
  await userEvent.click(screen.getByRole('button', { name: 'Log out anyway' }))
  expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  expect(localStorage.getItem('languagelearn.child.1')).toBeNull()
})

it('explains the rules for a new account before anything is sent', async () => {
  answers({ 'GET /api/account': [account(null)] })
  render(<AccountPage />, { wrapper: MemoryRouter })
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
  render(<AccountPage />, { wrapper: MemoryRouter })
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
  render(<AccountPage />, { wrapper: MemoryRouter })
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
  render(<AccountPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
  await fillIn('parent', PASSWORD, 'Create an account')

  expect(await screen.findByText('The username is taken. Choose another one.')).toBeInTheDocument()
})

it('shows what is stored in simple words', async () => {
  answers(loggedIn)
  render(<AccountPage />, { wrapper: MemoryRouter })

  expect(await screen.findByText(/created on 2 January 2026/)).toBeInTheDocument()
  expect(screen.getByText(/^Sunny: .*\(owl\).* 5 stars in all/)).toBeInTheDocument()
})

it('changes the password, and explains a wrong one', async () => {
  answers({ ...loggedIn, 'PUT /api/account/password': [status(422), status(204)] })
  render(<AccountPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Change the password' }))
  await userEvent.type(screen.getByLabelText('Old password'), 'wrong')
  await userEvent.type(screen.getByLabelText('New password'), 'too short')
  await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))
  expect(screen.getByText(/at least 12 characters/, { selector: '[role=alert] p' })).toBeVisible()

  await userEvent.type(screen.getByLabelText('New password'), ' no longer')
  await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))
  expect(await screen.findByText('Wrong password.')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))
  expect(await screen.findByText(/logged out everywhere else/)).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Control the account' })).toHaveFocus()
  const sent = server.mock.calls.filter(([, init]) => init?.method === 'PUT').at(-1)?.[1]?.body
  expect(sent).toBe(JSON.stringify({ password: 'wrong', newPassword: 'too short no longer' }))
})

it('deletes the account only with the password, and leaves nothing in the browser', async () => {
  localStorage.setItem('languagelearn.child.1', '{}')
  answers({
    ...loggedIn,
    'POST /api/account/delete': [status(422), status(429, { 'Retry-After': '60' }), status(204)],
  })
  render(<AccountPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Delete the account' }))
  await userEvent.type(screen.getByLabelText('Password'), 'wrong')
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  expect(await screen.findByText('Wrong password.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  expect(await screen.findByText(/Try again in 1 min/)).toBeInTheDocument()
  expect(localStorage.getItem('languagelearn.child.1')).not.toBeNull()

  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
  expect(await screen.findByText('The account has been deleted.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Log in' })).toHaveFocus()
  expect(localStorage.getItem('languagelearn.child.1')).toBeNull()
})

it('loads what is stored again after a new password, since the other logins are gone', async () => {
  answers({ ...loggedIn, 'PUT /api/account/password': [status(204)] })
  render(<AccountPage />, { wrapper: MemoryRouter })
  await screen.findByText(/^Sunny: /)
  const loads = () => server.mock.calls.filter(([path]) => path === '/api/account/data').length
  const before = loads()
  await userEvent.click(screen.getByRole('button', { name: 'Change the password' }))
  await userEvent.type(screen.getByLabelText('New password'), PASSWORD)
  await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))

  await vi.waitFor(() => {
    expect(loads()).toBe(before + 1)
  })
})

it.each(['Delete the account', 'Change the password', 'Download everything'])(
  'goes to the login when it was ended from another place: %s',
  async (action) => {
    answers(loggedIn)
    render(<AccountPage />, { wrapper: MemoryRouter })
    await screen.findByText(/^Sunny: /)
    answers({
      'GET /api/children/classrooms': [Response.json([])],
      'GET /api/children': [status(401)],
      'GET /api/account/data': [status(401)],
      'PUT /api/account/password': [status(401)],
    })
    await userEvent.click(screen.getByRole('button', { name: action }))
    if (action === 'Delete the account') {
      await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
    } else if (action === 'Change the password') {
      await userEvent.type(screen.getByLabelText('New password'), PASSWORD)
      await userEvent.click(screen.getByRole('button', { name: 'Save the password' }))
    }

    expect(await screen.findByText(/You are logged out/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Log in' })).toHaveFocus()
  },
)
