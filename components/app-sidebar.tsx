'use client'

import * as React from 'react'
import {
  BookOpen,
  CirclePlus,
  Clapperboard,
  LifeBuoy,
  Search,
  Send,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { NavMain } from '@/components/nav-main'
import { NavSecondary } from '@/components/nav-secondary'
import { NavUser } from '@/components/nav-user'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import Image from 'next/image'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogTrigger } from './ui/dialog'
import { LoginForm } from './login-form'
import { Input } from './ui/input'
import { useUserProfile } from '@/queryOptions/getUserProfile'
import Link from 'next/link'

// Les entrées en `#` sont des fonctionnalités à venir : on les garde au menu.
const staticData = {
  navMain: [
    {
      title: 'Explorer les refs',
      url: '/feed',
      icon: Clapperboard,
    },
    {
      title: 'Ajouter une ref',
      url: '/add',
      icon: CirclePlus,
    },
    {
      title: 'En ce moment',
      url: '#',
      icon: TrendingUp,
    },
    {
      title: 'Découvrir',
      url: '#',
      icon: BookOpen,
      items: [
        {
          title: 'Meme',
          url: '#',
        },
        {
          title: 'Slang',
          url: '#',
        },
        {
          title: 'Drip',
          url: '#',
        },
        {
          title: 'Spot',
          url: '#',
        },
      ],
    },
    {
      title: 'Ranking',
      url: '#',
      icon: Trophy,
    },
  ],
  navSecondary: [
    {
      title: 'Support',
      url: '#',
      icon: LifeBuoy,
    },
    {
      title: 'Feedback',
      url: '#',
      icon: Send,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: userProfile, isLoading } = useUserProfile()

  const userForNav = {
    name: userProfile?.username || 'anonyme',
    email: userProfile?.email,
    avatar: userProfile?.profile_picture || undefined,
  }

  return (
    <Sidebar variant='inset' {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size='lg' asChild>
              <Link href='/feed'>
                <div
                  className='
            flex items-center justify-center
            w-[88px] h-[40px]
            bg-white border-2 border-fg
            rounded-lg
            shadow-badge-sm
          '
                >
                  <Image
                    src='/logo.svg'
                    alt='Ref de Zinzin'
                    width={42}
                    height={42}
                    className='rounded-xl'
                    priority
                  />
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <div className='relative mx-2 mt-4'>
          <Search
            aria-hidden
            className='pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='text'
            placeholder='Trouver une ref'
            aria-label='Trouver une ref'
            className='pl-8 bg-white'
          />
        </div>
        {!userProfile && (
          <div className='mt-4 px-4'>
            <Dialog>
              <DialogTrigger asChild>
                <button type='button' className='cta-btn cta-btn--primary w-full'>
                  Connexion
                </button>
              </DialogTrigger>
              <LoginForm />
            </Dialog>
          </div>
        )}
        <NavMain items={staticData.navMain} />
        <NavSecondary items={staticData.navSecondary} className='mt-auto' />
      </SidebarContent>
      <SidebarFooter>
        {isLoading && (
          <div className='p-4'>
            <Skeleton className='h-10 w-full rounded-xl' />
          </div>
        )}
        {userProfile && <NavUser user={userForNav} />}
      </SidebarFooter>
    </Sidebar>
  )
}
