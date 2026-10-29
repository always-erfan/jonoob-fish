import { models } from '../database'
import type { ServiceResult } from './service-result'
import type { User, CreateUserInput, UpdateUserInput } from '../../shared/types'

export class UserService {
  getAll(): ServiceResult<User[]> {
    try {
      const data = models.user!.findAll()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getAllActive(): ServiceResult<User[]> {
    try {
      const data = models.user!.findAllActive()
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  getById(id: number): ServiceResult<User> {
    try {
      const data = models.user!.findById(id)
      if (!data) {
        return { success: false, error: 'User not found' }
      }
      return { success: true, data }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  create(data: CreateUserInput): ServiceResult<{ id: number }> {
    try {
      const existing = models.user!.findByUsername(data.username)
      if (existing) {
        return { success: false, error: 'Username already exists' }
      }
      const id = models.user!.create(data)
      return { success: true, data: { id } }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  update(id: number, data: UpdateUserInput): ServiceResult {
    try {
      const existing = models.user!.findById(id)
      if (!existing) {
        return { success: false, error: 'User not found' }
      }
      models.user!.updateById(id, data)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  updatePassword(id: number, newPasswordHash: string): ServiceResult {
    try {
      const existing = models.user!.findById(id)
      if (!existing) {
        return { success: false, error: 'User not found' }
      }
      models.user!.updatePassword(id, newPasswordHash)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  deactivate(id: number): ServiceResult {
    try {
      models.user!.deactivate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  activate(id: number): ServiceResult {
    try {
      models.user!.activate(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

export const userService = new UserService()
