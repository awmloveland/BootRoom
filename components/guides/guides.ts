import { collectingMoney } from '@/components/guides/collectingMoney'
import { dropouts } from '@/components/guides/dropouts'
import { fairTeams } from '@/components/guides/fairTeams'
import type { Guide } from '@/components/guides/types'

/** Every guide, in the order the guides page lists them. The sitemap follows it. */
export const GUIDES: Guide[] = [fairTeams, collectingMoney, dropouts]
