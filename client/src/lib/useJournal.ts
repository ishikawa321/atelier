import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { journalArticles } from '../data/journal'
export function useJournal() {
  return useQuery({ queryKey: ['journal'], queryFn: () => api<typeof journalArticles>('/journal') })
}
