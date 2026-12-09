import { createServer } from 'node:http'

const books = new Map([
  ['1', { id: '1', title: 'Kindred', price: 12.5 }],
  ['2', { id: '2', title: 'Frankenstein', price: 8.75 }],
])
let next = 3

const server = createServer(async (request, response) => {
  const send = (status, value) => {
    // Android's adb reverse can keep an idle tunnel open after Node has closed its socket.
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      Connection: 'close',
    })
    response.end(value === undefined ? undefined : JSON.stringify(value))
  }
  const url = new URL(request.url, 'http://localhost')
  const match = /^\/books(?:\/(\d+))?$/.exec(url.pathname)
  if (!match) return send(404, { message: 'Unknown endpoint' })
  const id = match[1]
  if (id && !books.has(id)) return send(404, { message: 'Book not found' })
  if (!id && request.method === 'GET') {
    const query = (url.searchParams.get('q') || '').toLowerCase()
    return send(
      200,
      [...books.values()].filter((book) => book.title.toLowerCase().includes(query)),
    )
  }
  if (id && request.method === 'DELETE') {
    books.delete(id)
    return send(204)
  }
  if ((!id && request.method === 'POST') || (id && request.method === 'PATCH')) {
    let data
    try {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return send(400, { message: 'Invalid JSON' })
    }
    const title = typeof data?.title === 'string' ? data.title.trim() : ''
    if (!title)
      return send(422, { message: 'Check the title', errors: { title: 'Enter a book title' } })
    const book = { id: id ?? String(next++), title, price: books.get(id)?.price ?? 0 }
    books.set(book.id, book)
    return send(id ? 200 : 201, book)
  }
  send(405, { message: 'Unsupported operation' })
})

server.listen(8787, '127.0.0.1', () => console.log('Catalog API at http://localhost:8787/books'))
