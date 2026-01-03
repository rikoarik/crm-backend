import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { SupabaseService } from '../common/supabase.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private supabaseService: SupabaseService,
  ) { }

  private getSupabase() {
    return this.supabaseService.getClient();
  }

  async validateUser(username: string, password: string): Promise<any> {
    console.log(`🔐 Login attempt for: ${username}`);
    const user = await this.usersService.getUserByUsername(username);

    if (!user) {
      console.log(`❌ User not found: ${username}`);
      return null;
    }

    console.log(`✅ User found: ${user.username}, role: ${user.role}, active: ${user.is_active}`);

    if (!user.is_active) {
      console.log(`❌ User is inactive`);
      throw new UnauthorizedException('User account is inactive');
    }

    // Verify password
    console.log(`🔑 Verifying password... hash exists: ${!!user.password_hash}`);
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash,
    );

    console.log(`🔑 Password valid: ${isPasswordValid}`);

    if (!isPasswordValid) {
      return null;
    }

    // Return user without password
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      provinceId: user.province_id,
      province: user.provinces,
    };
  }

  async login(username: string, password: string) {
    const user = await this.validateUser(username, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      username: user.username,
      sub: user.id,
      role: user.role,
      provinceId: user.provinceId
    };

    // Generate access token (15 minutes)
    const access_token = this.jwtService.sign(payload, {
      expiresIn: '15m',
    });

    // Generate refresh token (7 days)
    const refresh_token = this.jwtService.sign(payload, {
      expiresIn: '7d',
    });

    // Save refresh token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

    const supabase = this.getSupabase();
    const { error } = await supabase
      .from('refresh_tokens')
      .insert({
        user_id: user.id,
        token: refresh_token,
        expires_at: expiresAt.toISOString(),
        is_revoked: false,
      });

    if (error) {
      console.error('❌ Failed to save refresh token:', error);
      throw new Error('Failed to save refresh token');
    }

    return {
      access_token,
      refresh_token,
      user: user,
    };
  }

  async refreshToken(refreshToken: string) {
    const supabase = this.getSupabase();

    // Verify refresh token
    let payload: any;
    try {
      payload = this.jwtService.verify(refreshToken);
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Check if token exists in database and is not revoked
    const { data: tokenRecord, error } = await supabase
      .from('refresh_tokens')
      .select('*')
      .eq('token', refreshToken)
      .eq('is_revoked', false)
      .single();

    if (error || !tokenRecord) {
      throw new UnauthorizedException('Refresh token not found or revoked');
    }

    // Check if token is expired
    if (new Date(tokenRecord.expires_at) < new Date()) {
      // Mark as revoked
      await supabase
        .from('refresh_tokens')
        .update({ is_revoked: true })
        .eq('id', tokenRecord.id);

      throw new UnauthorizedException('Refresh token expired');
    }

    // Get user to ensure they still exist and are active
    const user = await this.usersService.getUserById(payload.sub);
    if (!user || !user.is_active) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Generate new access token
    const newPayload = {
      username: user.username,
      sub: user.id,
      role: user.role,
      provinceId: user.province_id,
    };

    const access_token = this.jwtService.sign(newPayload, {
      expiresIn: '15m',
    });

    return {
      access_token,
    };
  }

  async revokeRefreshToken(refreshToken: string, userId?: string) {
    const supabase = this.getSupabase();

    // If userId is provided, revoke all tokens for that user
    if (userId) {
      const { error } = await supabase
        .from('refresh_tokens')
        .update({ is_revoked: true, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('is_revoked', false);

      if (error) {
        console.error('❌ Failed to revoke refresh tokens:', error);
        throw new Error('Failed to revoke refresh tokens');
      }

      return { success: true, message: 'All refresh tokens revoked' };
    }

    // Otherwise, revoke specific token
    const { error } = await supabase
      .from('refresh_tokens')
      .update({ is_revoked: true, updated_at: new Date().toISOString() })
      .eq('token', refreshToken)
      .eq('is_revoked', false);

    if (error) {
      console.error('❌ Failed to revoke refresh token:', error);
      throw new Error('Failed to revoke refresh token');
    }

    return { success: true, message: 'Refresh token revoked' };
  }

  async getCurrentUser(userId: string) {
    const user = await this.usersService.getUserById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    // Return formatted user data
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      provinceId: user.province_id,
      province: user.provinces,
    };
  }
}

