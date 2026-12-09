import { createServer } from 'node:http'

const history = [
  { id: 'old-1', text: 'Welcome to the studio chat.', avatar: '../assets/mara.png' },
  { id: 'old-2', text: 'Thanks for starting this thread.', avatar: '../assets/jules.png' },
]
createServer((request, response) => {
  const found = request.method === 'GET' && request.url === '/history'
  response.writeHead(found ? 200 : 404, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(found ? history : { message: 'Unknown route' }))
}).listen(8788, '127.0.0.1')
