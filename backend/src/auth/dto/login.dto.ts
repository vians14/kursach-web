import { IsEmail, IsString, MinLength } from 'class-validator';

/** DTO входа: class-validator проверяет данные до попадания в сервис */
export class LoginDto {
  @IsEmail({}, { message: 'Некорректный e-mail' })
  email!: string;

  @IsString({ message: 'Пароль обязателен' })
  @MinLength(6, { message: 'Пароль должен содержать минимум 6 символов' })
  password!: string;
}