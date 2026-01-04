import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) { }

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async createUser(createUserDto: CreateUserDto) {
    const supabase = this.getSupabase();

    // Validate province if admin role
    if (createUserDto.role === 'admin' && !createUserDto.provinceId) {
      throw new BadRequestException(
        'Province ID is required for admin role',
      );
    }

    // Check if username exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id')
      .eq('username', createUserDto.username)
      .maybeSingle();

    if (checkError) {
      console.error('❌ Error checking username existence:', checkError);
      throw new InternalServerErrorException(
        `Failed to check username availability: ${checkError.message}`,
      );
    }

    if (existingUser) {
      throw new ConflictException('Username already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

    // Prepare user data
    const userData: any = {
      username: createUserDto.username,
      email: createUserDto.email,
      password_hash: passwordHash,
      role: createUserDto.role,
      is_active: true,
    };

    if (createUserDto.provinceId) {
      userData.province_id = createUserDto.provinceId;
    }

    console.log('📝 Creating user:', JSON.stringify({ ...userData, password_hash: '***' }));

    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select()
      .single();

    if (error) {
      console.error('❌ Failed to create user:', error);
      throw new InternalServerErrorException(
        `Failed to create user: ${error.message}`,
      );
    }

    // Remove password_hash from response
    const { password_hash, ...userWithoutPassword } = data;
    return userWithoutPassword;
  }

  async getAllUsers() {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('users')
      .select(`
        id,
        username,
        email,
        role,
        is_active,
        created_at,
        updated_at,
        province_id
      `)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch users: ${error.message}`);
    }

    // Fetch all provinces for lookup
    const { data: provinces } = await supabase
      .from('provinces')
      .select('id, code, name');

    const provinceMap = new Map((provinces || []).map(p => [p.id, p]));

    // Transform and add province data
    return (data || []).map((user: any) => {
      const { password_hash, ...userWithoutPassword } = user;
      return {
        ...userWithoutPassword,
        provinces: user.province_id ? provinceMap.get(user.province_id) || null : null,
      };
    });
  }

  async getUserById(id: string) {
    const supabase = this.getSupabase();
    const { data, error } = await supabase
      .from('users')
      .select(`
        id,
        username,
        email,
        role,
        is_active,
        created_at,
        updated_at,
        province_id
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // If user has a province_id, fetch the province separately
    if (data.province_id) {
      const { data: province } = await supabase
        .from('provinces')
        .select('id, code, name')
        .eq('id', data.province_id)
        .single();

      return { ...data, provinces: province };
    }

    return { ...data, provinces: null };
  }

  async getUserByUsername(username: string) {
    const supabase = this.getSupabase();
    console.log(`🔍 getUserByUsername: Looking for "${username}"`);

    // Query without join to avoid schema cache issues
    const { data, error } = await supabase
      .from('users')
      .select(`
        id,
        username,
        email,
        role,
        is_active,
        password_hash,
        province_id
      `)
      .eq('username', username)
      .single();

    console.log(`🔍 getUserByUsername: error=${error?.message}, data=${!!data}`);

    if (error || !data) {
      return null;
    }

    // If user has a province_id, fetch the province separately
    if (data.province_id) {
      const { data: province } = await supabase
        .from('provinces')
        .select('id, code, name')
        .eq('id', data.province_id)
        .single();

      return { ...data, provinces: province };
    }

    return { ...data, provinces: null };
  }

  async updateUser(id: string, updateUserDto: UpdateUserDto) {
    const supabase = this.getSupabase();

    // Check if user exists
    await this.getUserById(id);

    const updateData: any = {};

    if (updateUserDto.username) {
      // Check if username is taken by another user
      const { data: existing } = await supabase
        .from('users')
        .select('id')
        .eq('username', updateUserDto.username)
        .neq('id', id)
        .single();

      if (existing) {
        throw new ConflictException('Username already taken');
      }
      updateData.username = updateUserDto.username;
    }

    if (updateUserDto.email) {
      updateData.email = updateUserDto.email;
    }

    if (updateUserDto.password) {
      updateData.password_hash = await bcrypt.hash(updateUserDto.password, 10);
    }

    if (updateUserDto.role) {
      updateData.role = updateUserDto.role;
    }

    if (updateUserDto.provinceId !== undefined) {
      if (updateUserDto.role === 'admin' && !updateUserDto.provinceId) {
        throw new BadRequestException(
          'Province ID is required for admin role',
        );
      }
      updateData.province_id = updateUserDto.provinceId || null;
    }

    if (updateUserDto.isActive !== undefined) {
      updateData.is_active = updateUserDto.isActive;
    }

    updateData.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select(`
        id,
        username,
        email,
        role,
        is_active,
        created_at,
        updated_at,
        province_id
      `)
      .single();

    if (error) {
      throw new Error(`Failed to update user: ${error.message}`);
    }

    // Fetch province if exists
    if (data.province_id) {
      const { data: province } = await supabase
        .from('provinces')
        .select('id, code, name')
        .eq('id', data.province_id)
        .single();

      return { ...data, provinces: province };
    }

    return { ...data, provinces: null };
  }

  async assignProvince(userId: string, provinceId: string) {
    const supabase = this.getSupabase();

    // Check if user exists
    const user = await this.getUserById(userId);

    if (user.role !== 'admin') {
      throw new BadRequestException(
        'Only admin users can be assigned to a province',
      );
    }

    // Check if province exists
    const { data: province } = await supabase
      .from('provinces')
      .select('id')
      .eq('id', provinceId)
      .single();

    if (!province) {
      throw new NotFoundException(`Province with ID ${provinceId} not found`);
    }

    const { data, error } = await supabase
      .from('users')
      .update({ province_id: provinceId, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select(`
        id,
        username,
        email,
        role,
        is_active,
        province_id
      `)
      .single();

    if (error) {
      throw new Error(`Failed to assign province: ${error.message}`);
    }

    // Fetch the province info
    const { data: provinceData } = await supabase
      .from('provinces')
      .select('id, code, name')
      .eq('id', provinceId)
      .single();

    return { ...data, provinces: provinceData };
  }

  async deleteUser(id: string) {
    const supabase = this.getSupabase();

    // Check if user exists
    await this.getUserById(id);

    const { error } = await supabase.from('users').delete().eq('id', id);

    if (error) {
      throw new Error(`Failed to delete user: ${error.message}`);
    }

    return { success: true };
  }
}

