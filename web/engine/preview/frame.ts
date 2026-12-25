export const query = new URLSearchParams(location.search)
export const lang = query.get('lang') === 'en' ? 'en' : 'zh'
export const send = (type: string, detail: unknown = '') => {
  if (parent !== window) parent.postMessage({ channel: 'nimi-demo', type, detail }, location.origin)
}
export const exit = () => send('exit')
