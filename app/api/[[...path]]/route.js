import {dispatch} from '../../../lib/legacy-api'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const GET=request=>dispatch(request)
export const HEAD=GET
export const POST=GET
export const PUT=GET
export const PATCH=GET
export const DELETE=GET
export const OPTIONS=GET
