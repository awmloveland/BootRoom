import type { ReactNode } from 'react'

export interface GuideSection {
  title: string
  body: ReactNode
}

export interface Guide {
  slug: string
  /** Short topic shown above the title. */
  topic: string
  topicClass: string
  title: string
  /** Search result and link preview description. */
  description: string
  /** One line for the guide's card. */
  summary: string
  /** Opening paragraph, under the title. */
  intro: string
  /** Small illustration at the top of the guide's card. */
  picture: ReactNode
  sections: GuideSection[]
  cta: { title: string; body: string }
}
