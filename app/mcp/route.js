import {dispatch} from '../../lib/legacy-api'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const GET=request=>dispatch(request,'/mcp')
export const POST=GET
