import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateRoleDto {
  @IsIn(['admin', 'user'], { message: 'Роль должна быть admin или user' })
  role!: 'admin' | 'user';
}

export class AdminCreateUserDto {
  @IsString({ message: 'E-mail обязателен' })
  email!: string;

  @IsString({ message: 'Имя обязательно' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа' })
  name!: string;

  @IsString({ message: 'Пароль обязателен' })
  @MinLength(6, { message: 'Пароль должен содержать минимум 6 символов' })
  password!: string;

  @IsOptional()
  @IsIn(['admin', 'user'], { message: 'Роль должна быть admin или user' })
  role?: 'admin' | 'user';
}

export class CategoryDto {
  @IsString({ message: 'Slug обязателен' })
  @MinLength(2, { message: 'Slug: минимум 2 символа' })
  slug!: string;

  @IsString({ message: 'Название обязательно' })
  @MinLength(2, { message: 'Название: минимум 2 символа' })
  name!: string;

  @IsOptional()
  @IsString()
  color?: string;
}