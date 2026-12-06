import { useSearchParams } from 'react-router-dom'
import Container from '../components/ui/Container'
import ActionForm from '../components/forms/ActionForm'
import { api } from '../lib/api'
export default function UnsubscribePage() {
  const [params] = useSearchParams()
  return <main className="section-spacing"><Container><h1 className="section-heading">Newsletter preferences</h1><div className="mt-8 max-w-lg">{params.get('token') ? <ActionForm label="Unsubscribe" submit={async () => (await api('/newsletter/unsubscribe', 'POST', { token: params.get('token') })).message}><p>Stop receiving newsletter campaigns from ATELIER.</p></ActionForm> : <p>Open the unsubscribe link included in your newsletter.</p>}</div></Container></main>
}
