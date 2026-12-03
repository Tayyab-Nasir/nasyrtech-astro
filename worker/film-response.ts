// The asset binding can return the full MP4 for a Range request. Stream just the
// requested bytes so native players can seek without downloading the rest.
export function filmResponse(request: Request, response: Response, publishedBytes?: number): Response {
  if (response.status !== 200 || !['GET','HEAD'].includes(request.method)) return response;
  const size = Number(response.headers.get('Content-Length') || publishedBytes);
  if (!Number.isSafeInteger(size) || size < 1 || !['identity', null].includes(response.headers.get('Content-Encoding'))) return response;

  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
  const validator = request.headers.get('If-Range');
  const matches = !validator || (!validator.startsWith('W/') && [headers.get('ETag'),headers.get('Last-Modified')].includes(validator));
  if (request.method === 'HEAD' || !response.body || !range || !(range[1] || range[2]) || !matches) {
    return new Response(response.body, {headers});
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size-1) : size-1;
  if (start >= size || start > end) {
    void response.body.cancel().catch(()=>{});
    headers.set('Content-Range', 'bytes */'+size);
    headers.set('Content-Length', '0');
    return new Response(null, {status:416, headers});
  }
  headers.set('Content-Range', 'bytes '+start+'-'+end+'/'+size);
  headers.set('Content-Length', String(end-start+1));
  if (start===0 && end===size-1) return new Response(response.body, {status:206, headers});

  let offset = 0;
  const selected = response.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({
    transform(chunk, controller) {
      const first = offset;
      offset += chunk.byteLength;
      if (offset > start) controller.enqueue(chunk.subarray(Math.max(0,start-first), Math.min(chunk.byteLength,end-first+1)));
      if (offset > end) controller.terminate();
    },
  }));
  return new Response(selected, {status:206, headers});
}
