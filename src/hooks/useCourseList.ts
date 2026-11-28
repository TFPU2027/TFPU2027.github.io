import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../app/AuthProvider';
import { coursesFor } from '../services/api';
export function useCourseList() {
  const { profile } = useAuth();
  return useQuery({
    queryKey: [
      'courses',
      profile?.id,
      JSON.stringify(profile?.courseIds || []),
      profile?.role,
      profile?.status,
    ],
    queryFn: () => coursesFor(profile!),
    enabled: !!profile && profile.status === 'approved',
  });
}
