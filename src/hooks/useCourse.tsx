import { createContext, useContext, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../app/AuthProvider';
import { coursesFor, contentFor } from '../services/api';
import type { Content, Course } from '../../functions/src/domain';
import { isVisible } from '../../functions/src/domain';
import { Loading, ErrorNotice, Empty } from '../components/Feedback';
import { errorMessage } from '../lib/errors';
type ContextValue = {
  course: Course;
  courses: Course[];
  items: Content[];
  staff: boolean;
  setCourseId: (id: string) => void;
  reload: () => Promise<unknown>;
};
const Context = createContext<ContextValue | null>(null);
export function CourseProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [selected, setCourseId] = useState('');
  const staff = profile?.role !== 'student';
  const courses = useQuery({
    queryKey: ['courses', profile?.id, profile?.courseIds, profile?.role],
    queryFn: () => coursesFor(profile!),
    enabled: !!profile,
  });
  const course = courses.data?.find((c) => c.id === selected) || courses.data?.[0];
  const content = useQuery({
    queryKey: ['content', course?.id, staff],
    queryFn: () => contentFor(course!.id),
    enabled: !!course,
    refetchInterval: 60000,
  });
  if (courses.isLoading || content.isLoading) return <Loading />;
  if (courses.error || content.error)
    return (
      <ErrorNotice
        message={errorMessage(courses.error || content.error)}
        retry={() => {
          void courses.refetch();
          void content.refetch();
        }}
      />
    );
  if (!course)
    return (
      <Empty>
        <h1>Nema dodijeljenih kolegija</h1>
        <p>
          {profile?.role === 'administrator'
            ? 'Uvezite izvorni kolegij skriptom za migraciju ili otvorite upravljanje kolegijima.'
            : 'Administrator će vam dodijeliti kolegij nakon provjere upisa.'}
        </p>
      </Empty>
    );
  return (
    <Context.Provider
      value={{
        course,
        courses: courses.data || [],
        items: (content.data || []).filter((i) => staff || isVisible(i)),
        staff,
        setCourseId,
        reload: async () => {
          await courses.refetch();
          await content.refetch();
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useCourse() {
  const c = useContext(Context);
  if (!c) throw new Error('Missing course context');
  return c;
}
