import { IsString, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsString({ message: 'Имя обязательно' })
  @MinLength(2, { message: 'Имя должно содержать минимум 2 символа' })
  name!: string;
}