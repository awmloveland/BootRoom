import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { GuideArticle } from '@/components/guides/GuideArticle'
import { GUIDES } from '@/components/guides/guides'

interface Props {
  params: Promise<{ guide: string }>
}

async function findGuide(params: Props['params']) {
  const { guide: slug } = await params
  return GUIDES.find((guide) => guide.slug === slug) ?? notFound()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, title, description } = await findGuide(params)
  const url = `/guides/${slug}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title,
      description,
      siteName: 'Craft Football',
      url,
      images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Craft Football' }],
    },
  }
}

export default async function GuidePage({ params }: Props) {
  return <GuideArticle guide={await findGuide(params)} />
}
