export async function* readSSE(body) {
  if (!body) {
    throw new Error('Missing response stream.')
  }

  const reader = body.getReader()
  const decoder = new TextDecoder()

  let buffer = ''

  try {
    while (true) {
      const { value, done } = await reader.read()

      buffer += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true })

      let boundary

      while ((boundary = buffer.match(/\r?\n\r?\n/))) {
        const frame = buffer.slice(0, boundary.index)

        buffer = buffer.slice(
          boundary.index + boundary[0].length
        )

        let event = 'message'
        const data = []

        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith('event:')) {
            event = line.slice(6).trim()
          }

          if (line.startsWith('data:')) {
            data.push(line.slice(5).trimStart())
          }
        }

        if (data.length) {
          yield {
            event,
            data: JSON.parse(data.join('\n')),
          }
        }
      }

      if (done) break
    }

    if (buffer.trim()) {
      throw new Error('Incomplete SSE frame.')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}