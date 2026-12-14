// Every word on the page. Texts and ink pairs follow the GitHub profile
// (makriq/makriq, render/content.mjs); keep the two in step.

export const SITE = {
  url: 'https://makriq.com',
  name: 'makriq',
  source: 'https://github.com/makriq/makriq.com',
};

export const PROFILE = {
  name: 'makriq',
  github: 'https://github.com/makriq',
  kicker: 'Москва · независимый разработчик',
  sub: 'Android-клиенты для обхода блокировок, прошивки для умной колонки и 3D-принтера, конфигурация NixOS.',
  stack: ['Kotlin', 'Rust', 'Dart', 'Go', 'Nix'],
  inks: ['blue', 'pink', 'yellow'],
};

// Riso drum colours. Names are the ones printed on the drums.
export const INK = {
  blue: { hex: '#0078BF', name: 'Blue' },
  pink: { hex: '#FF48B0', name: 'Fluorescent Pink' },
  yellow: { hex: '#FFE800', name: 'Yellow' },
  red: { hex: '#F15060', name: 'Bright Red' },
  orange: { hex: '#FF6C2F', name: 'Orange' },
  green: { hex: '#00A95C', name: 'Green' },
  teal: { hex: '#00838A', name: 'Teal' },
  aqua: { hex: '#5EC8E5', name: 'Aqua' },
  violet: { hex: '#765BA7', name: 'Violet' },
  sunflower: { hex: '#FFB511', name: 'Sunflower' },
  grey: { hex: '#A39E97', name: 'Light Gray' },
  black: { hex: '#2B2A29', name: 'Black' },
};

// Order here is the order on the page. `span` is the width in a 12-column grid.
export const PROJECTS = {
  FlClashM: {
    repo: 'makriq-org/FlClashM',
    title: 'FlClashM',
    kind: 'Android · Flutter',
    art: 'toggle',
    inks: ['green', 'blue'],
    line: 'Обход блокировок за одной кнопкой. Внутри mihomo, NaiveProxy, ByeDPI, OlcRTC и StormDNS.',
    hint: 'нажмите на переключатель',
    span: 7,
  },
  qwdtt: {
    repo: 'makriq-org/qwdtt',
    title: 'qWDTT',
    kind: 'Android · Kotlin',
    art: 'call',
    inks: ['blue', 'pink'],
    line: 'WireGuard через TURN-серверы VK. Для провайдера туннель выглядит как обычный звонок.',
    hint: 'нажмите, чтобы позвонить',
    span: 5,
  },
  'petrovich-assistant': {
    repo: 'makriq-fun/petrovich-assistant',
    title: 'Петрович',
    kind: 'Rust · Яндекс Станция',
    art: 'voice',
    inks: ['violet', 'red'],
    line: 'Голосовой помощник вместо Алисы. Живёт прямо на Станции Мини 2: таймеры, свет, Spotify, YouTube.',
    hint: 'поводите курсором',
    span: 5,
  },
  'kobra-os': {
    repo: 'makriq-fun/kobra-os',
    title: 'Kobra OS',
    kind: 'Rust · Klipper',
    art: 'print',
    inks: ['teal', 'sunflower'],
    line: 'Открытая прошивка для Anycubic Kobra 2 Pro: Klipper, Moonraker, Mainsail и свой сенсорный экран.',
    hint: 'нажмите, чтобы напечатать заново',
    span: 7,
  },
  iris: {
    repo: 'makriq-fun/iris',
    title: 'Iris',
    kind: 'Android · Compose',
    art: 'iris',
    inks: ['violet', 'aqua'],
    line: 'Клиент для камер iCSee без облачного приложения: эфир в HEVC, архив, события и свой сервер записей.',
    hint: 'нажмите, чтобы сделать снимок',
    span: 4,
  },
  'vimium-c-screenshots': {
    repo: 'makriq-fun/vimium-c-screenshots',
    title: 'Vimium C',
    kind: 'Firefox · Zen',
    art: 'keys',
    inks: ['pink', 'violet'],
    line: 'Скриншот элемента, страницы или экрана одной клавиатурой. PNG сразу попадает в буфер обмена.',
    hint: 'клавиши h j k l',
    span: 4,
  },
  FlClash: {
    repo: 'makriq-org/FlClash',
    title: 'FlClash',
    kind: 'Android · форк',
    art: 'split',
    inks: ['teal', 'green'],
    line: 'Независимый форк FlClash: приватный VPN-режим и раздельное туннелирование по профилю.',
    hint: 'нажмите, чтобы соединить',
    span: 4,
  },
};

export const ORGS = {
  'makriq-org': {
    inks: ['blue', 'yellow'],
    motif: 'net',
    word: 'Сеть',
    short: 'Android-клиенты и сервисы',
  },
  'makriq-fun': {
    inks: ['red', 'yellow'],
    motif: 'burst',
    word: 'Мастерская',
    short: 'Прошивки и клиенты для устройств',
  },
  'makriq-nix': {
    inks: ['teal', 'sunflower'],
    motif: 'hex',
    word: 'Система',
    short: 'Конфигурация NixOS',
  },
  'makriq-archive': {
    inks: ['grey', 'black'],
    motif: 'boxes',
    word: 'Архив',
    short: 'Завершённые проекты',
  },
};
