
import  { getAssignableUsers } from '../data-access/auth.repository'

export class AuthenticationService {
    static async getAssignableUsers (role: string, companyId: string) {
        return await getAssignableUsers(role as string, companyId as string)
    }
    
}