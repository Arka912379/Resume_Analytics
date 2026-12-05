import { Outlet, useLocation, useNavigation, useRevalidator } from 'react-router-dom'
import { hasAccountData } from './ProtectedRoute.js'

function Block({ className }) {
  return <span aria-hidden="true" className={'block bg-black/15 motion-safe:animate-pulse ' + className} />
}

function DetailSkeleton({ page = '/' }) {
  const profile = page.toLowerCase() === '/profile'
  const dashboard = page === '/'
  const card = 'border-2 border-[#111] p-5 shadow-[6px_6px_0_#111]'

  return (
    <div role="status" aria-label="Loading account details" className="grid gap-6">
      {(profile || dashboard) && (
        <div className={profile ? 'grid gap-6 lg:grid-cols-[5fr_8fr]' : 'grid gap-6 lg:grid-cols-[1.16fr_1fr]'}>
          <div className={card + (profile ? ' flex flex-col items-center bg-[#b9a7fb]' : ' bg-[#5fdc98]')}>
            <Block className={profile ? 'my-5 size-32 rounded-full' : 'mb-8 h-8 w-32'} />
            <Block className="my-3 h-9 w-32" /><Block className="h-4 w-40" />
          </div>
          <div className={card + ' grid gap-5 bg-white'}>
            {[1, 2, 3].map(row => <Block key={row} className="h-10 w-full" />)}
          </div>
        </div>
      )}
      {dashboard && <div className="grid gap-6 sm:grid-cols-3">{[1, 2, 3].map(row =>
        <div key={row} className={card + ' bg-white'}><Block className="h-5 w-24" /><Block className="mt-3 h-8 w-16" /></div>
      )}</div>}
      {!profile && <div className={card + ' grid gap-4 bg-white'}>
        {[1, 2, 3].map(row => <Block key={row} className="h-8 w-full" />)}
      </div>}
    </div>
  )
}

export default function AccountSkeleton({ pathname }) {
  const location = useLocation()
  return (
    <div className="flex min-h-screen bg-[#f7f7f7]">
      <div aria-hidden="true" className="w-[18%] shrink-0 border-r-2 border-black bg-[#5fdc98] p-3 sm:p-5">
        <Block className="mb-10 h-12 w-3/4" />
        {[1, 2, 3, 4, 5].map(row => <Block key={row} className="mb-6 h-7 w-full" />)}
      </div>
      <div className="min-w-0 flex-1 px-4 pb-8 sm:px-7">
        <div className="flex min-h-32 items-start justify-between gap-4 pt-6 sm:min-h-44">
          <Block className="mt-4 h-10 w-2/5 border-2 border-black bg-[#b290ff]" />
          <div role="status" aria-label="Loading your profile" className="flex items-center gap-3">
            <Block className="size-10 rounded-full border-2 border-black bg-[#b290ff] sm:size-12" />
            <Block className="hidden h-4 w-24 sm:block" />
          </div>
        </div>
        <DetailSkeleton page={pathname ?? location.pathname} />
      </div>
    </div>
  )
}

export function PendingAccountLayout() {
  const navigation = useNavigation()
  const current = useLocation()
  const revalidator = useRevalidator()
  const pending = navigation.location ?? (revalidator.state === 'loading' ? current : null)
  if (pending && !/^\/(login|signup)\/?$/i.test(pending.pathname) && !hasAccountData(pending.pathname)) {
    return <AccountSkeleton pathname={pending.pathname} />
  }
  return <Outlet />
}
