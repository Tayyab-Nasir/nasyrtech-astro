// Only the service selector is useful to the assistant. Do not send campaign
// or arbitrary query parameters with the conversation.
export function chatPageContext(pathname:string, search:string):string {
  const services=new URLSearchParams(search).getAll('service');
  const service=services.length===1?services[0]:'';
  return service&&/^[a-z0-9-]{1,80}$/.test(service)
    ? `${pathname}?service=${encodeURIComponent(service)}`
    : pathname;
}
