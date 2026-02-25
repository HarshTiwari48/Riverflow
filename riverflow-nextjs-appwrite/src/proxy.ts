import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import getOrCreateDB from './models/server/dbSetup'
import getOrCreateStorage from './models/server/storage.collection'
 
// This function can be marked `async` if using `await` inside
export async function proxy(request: NextRequest) {

  await Promise.all([
    getOrCreateDB(),
    getOrCreateStorage(),
  ])

  return NextResponse.next()
}
 

export const config = {
  /*mathcall request paths except for the ones that starts with:
  - api
  -_next/static
  -_next/image
  - favicon.com

  */
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)"
  ],
}