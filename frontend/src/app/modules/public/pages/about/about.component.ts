import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Открытая страница «Как это работает» — про пользовательский сценарий,
 * без описания устройства приложения и технологий.
 */
@Component({
  selector: 'app-about',
  imports: [RouterLink],
  template: `
    <section class="page-head">
      <div>
        <h1>Как это работает</h1>
        <p class="page-head__lead">
          Четыре простых шага — и вы больше не вспоминаете на кассе в аптеке,
          что именно закончилось дома.
        </p>
      </div>
    </section>

    <section class="steps">
      @for (step of steps; track step.title; let i = $index) {
        <article class="step">
          <span class="step__num">{{ (i + 1).toString().padStart(2, '0') }}</span>
          <div>
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
          </div>
        </article>
      }
    </section>

    <section>
      <h2>Что можно делать</h2>
      <p class="section-lead">Всё, что нужно для порядка в домашней аптечке.</p>

      <div class="features">
        @for (item of abilities; track item.title) {
          <article class="feature-card">
            <span class="feature-card__icon">{{ item.icon }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.text }}</p>
          </article>
        }
      </div>
    </section>

    <section class="cta">
      <h2>Попробуйте прямо сейчас</h2>
      <p>Заведите аккаунт и добавьте первое лекарство — это займёт меньше минуты.</p>
      <a class="btn btn--primary btn--lg" routerLink="/auth/register">Создать аптечку</a>
    </section>
  `,
})
export class AboutComponent {
  protected readonly steps = [
    {
      title: 'Зарегистрируйтесь',
      text: 'Укажите имя, почту и пароль — этого достаточно. Аптечка сразу будет вашей и только вашей.',
    },
    {
      title: 'Добавьте лекарства',
      text: 'Название, категория, форма, дозировка, количество и срок годности. На каждую упаковку уходит около минуты.',
    },
    {
      title: 'Следите за сроками',
      text: 'Просроченное подсвечивается красным, истекающее в течение месяца — янтарным. Сразу видно, что пора заменить.',
    },
    {
      title: 'Собирайтесь в аптеку',
      text: 'Откройте список покупок: в нём уже есть всё, что закончилось или скоро закончится. Осталось только распечатать.',
    },
  ];

  protected readonly abilities = [
    {
      icon: '🔍',
      title: 'Быстрый поиск',
      text: 'Поиск по названию и заметкам, фильтры по категориям и статусу срока, сортировка по сроку или остатку.',
    },
    {
      icon: '📅',
      title: 'Календарь сроков',
      text: 'Все даты в одном формате и с подсказкой, сколько дней осталось до истечения.',
    },
    {
      icon: '🔔',
      title: 'Напоминания',
      text: 'Для лекарств с указанным временем приёма приложение напоминает, что пора принять.',
    },
    {
      icon: '📤',
      title: 'Выгрузка списка',
      text: 'Список в аптеку можно сохранить файлом, скопировать текстом или сразу отправить на печать.',
    },
    {
      icon: '👤',
      title: 'Личный профиль',
      text: 'Можно изменить имя и настроить, показывать ли напоминания.',
    },
    {
      icon: '🔒',
      title: 'Приватность',
      text: 'Данные аптечки доступны только владельцу аккаунта.',
    },
  ];
}