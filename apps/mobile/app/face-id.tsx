// The Face ID offer for someone new, over the league they have just started or joined.
import { useEffect } from 'react'
import { useAuth } from '~/providers/AuthProvider'
import { FaceIdOffer } from '~/ui/FaceIdOffer'
import { goBack } from '~/ui/Page'

export default function FaceId() {
  const { loading, userId } = useAuth()
  useEffect(() => { if (!loading && !userId) goBack() }, [loading, userId])
  return userId ? <FaceIdOffer userId={userId} onDone={goBack} /> : null
}
