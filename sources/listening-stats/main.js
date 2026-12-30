// Listening statistics, like Spicetify's Stats: your listening time, albums, artists and songs of the last 7 days, the
// last 4 weeks, each year and all time. All time comes from Apple Music's own play counts, every device included; the
// other periods count what plays on this PC, where a song is a play after 30 seconds of listening. The counts stay on
// the PC, in this element's storage. Artworks and Apple Music links come from Apple's catalog, by name.
const { h, Fragment, useState, useEffect, useMemo } = Ampify.React;
const { Button, Card, Tabs, Text } = Ampify.components;

Ampify.i18n.define({
  en: {
    title: "Listening stats", time: "Listening time", plays: "Plays", songs: "Songs", artists: "Artists",
    play: "1 play", playCount: "{count} plays", topSongs: "Top songs", byDay: "Day by day", byHour: "Hour by hour",
    empty: "Nothing yet: songs count after 30 seconds of listening.", hours: "{hours} h {minutes} min",
    minutes: "{minutes} min", openDetails: "See its stats", listen: "Play in Apple Music", openAlbum: "Open the album",
    openArtist: "Open the artist", firstPlay: "First listen", lastPlay: "Last listen", added: "Added to the library",
    notFound: "Not found on Apple Music.", "kind.artist": "Artist", "kind.song": "Song", "kind.album": "Album",
    reading: "Reading your library…",
    libraryError: "Apple Music's library could not be read. The other periods show what plays on this device.",
    libraryNote: "Apple Music's own play counts, every device included; the other periods count what plays on this device.",
    week: "7 days", month: "4 weeks", all: "All time", wholeHours: "{hours} h", hour: "{hour}",
    summary: "{plays} of {songs} songs.", more: "{time} more than the week before.",
    less: "{time} less than the week before.", discovered: "You discovered {count} artists.",
    discoveredOne: "You discovered 1 artist.", inARow: "That is {days} days of music in a row.",
    morning: "Mostly in the morning, around {hour}.", afternoon: "Mostly in the afternoon, around {hour}.",
    evening: "Mostly in the evening, around {hour}.", night: "Mostly at night, around {hour}.",
    record: "Record: {time}, on {date}.", share: "Share", story: "Story", square: "Square", copy: "Copy the picture",
    save: "Save the picture", copied: "Copied", saved: "Saved", shareFailed: "The picture could not be made.",
    color: "Color {number}", thisWeek: "This week", theseWeeks: "These 4 weeks", myYear: "My {year}",
    deviceNote: "Only what plays on this device: a song counts after 30 seconds. For every device, choose All time.",
  },
  fr: {
    title: "Statistiques d'écoute", time: "Temps d'écoute", plays: "Écoutes", songs: "Morceaux", artists: "Artistes",
    play: "1 écoute", playCount: "{count} écoutes", topSongs: "Morceaux les plus écoutés", byDay: "Jour par jour",
    byHour: "Heure par heure", empty: "Rien pour l'instant : un morceau compte après 30 secondes d'écoute.",
    hours: "{hours} h {minutes} min", minutes: "{minutes} min", openDetails: "Voir ses statistiques",
    listen: "Écouter dans Apple Music", openAlbum: "Ouvrir l'album", openArtist: "Ouvrir l'artiste",
    firstPlay: "Première écoute", lastPlay: "Dernière écoute", added: "Ajouté à la bibliothèque",
    notFound: "Introuvable sur Apple Music.", "kind.artist": "Artiste", "kind.song": "Morceau", "kind.album": "Album",
    reading: "Lecture de votre bibliothèque…",
    libraryError: "La bibliothèque d'Apple Music n'a pas pu être lue. Les autres périodes montrent ce qui joue sur cet appareil.",
    libraryNote: "Les compteurs d'Apple Music, tous vos appareils compris ; les autres périodes comptent ce qui joue sur cet appareil.",
    week: "7 jours", month: "4 semaines", all: "Toujours", wholeHours: "{hours} h", hour: "{hour} h",
    summary: "{plays} de {songs} morceaux.", more: "{time} de plus que la semaine d'avant.",
    less: "{time} de moins que la semaine d'avant.", discovered: "Vous avez découvert {count} artistes.",
    discoveredOne: "Vous avez découvert 1 artiste.", inARow: "Cela fait {days} jours de musique d'affilée.",
    morning: "Surtout le matin, vers {hour}.", afternoon: "Surtout l'après-midi, vers {hour}.",
    evening: "Surtout le soir, vers {hour}.", night: "Surtout la nuit, vers {hour}.",
    record: "Record : {time}, le {date}.", share: "Partager", story: "Story", square: "Carré", copy: "Copier l'image",
    save: "Enregistrer l'image", copied: "Copiée", saved: "Enregistrée", shareFailed: "L'image n'a pas pu être faite.",
    color: "Couleur {number}", thisWeek: "Cette semaine", theseWeeks: "Ces 4 semaines", myYear: "Mon année {year}",
    deviceNote: "Seulement ce qui joue sur cet appareil : un morceau compte après 30 secondes. Pour tous vos appareils, choisissez Toujours.",
  },
  de: {
    title: "Hörstatistik", time: "Hörzeit", plays: "Wiedergaben", songs: "Titel", artists: "Künstler",
    play: "1 Wiedergabe", playCount: "{count} Wiedergaben", topSongs: "Meistgehörte Titel", byDay: "Nach Tag",
    byHour: "Nach Stunde", empty: "Noch nichts: Ein Titel zählt nach 30 Sekunden.",
    hours: "{hours} Std. {minutes} Min.", minutes: "{minutes} Min.", openDetails: "Statistik ansehen",
    listen: "In Apple Music hören", openAlbum: "Album öffnen", openArtist: "Künstler öffnen",
    firstPlay: "Zuerst gehört", lastPlay: "Zuletzt gehört", added: "Zur Mediathek hinzugefügt",
    notFound: "Nicht in Apple Music gefunden.", "kind.artist": "Künstler", "kind.song": "Titel", "kind.album": "Album",
    reading: "Mediathek wird gelesen …",
    libraryError: "Die Mediathek von Apple Music konnte nicht gelesen werden. Die anderen Zeiträume zeigen, was auf diesem Gerät läuft.",
    libraryNote: "Die Zähler von Apple Music, alle Geräte inbegriffen; die anderen Zeiträume zählen, was auf diesem Gerät läuft.",
    week: "7 Tage", month: "4 Wochen", all: "Gesamt", wholeHours: "{hours} Std.", hour: "{hour} Uhr",
    summary: "{plays} von {songs} Titeln.", more: "{time} mehr als in der Woche davor.",
    less: "{time} weniger als in der Woche davor.", discovered: "Sie haben {count} Künstler entdeckt.",
    discoveredOne: "Sie haben 1 Künstler entdeckt.", inARow: "Das sind {days} Tage Musik am Stück.",
    morning: "Vor allem morgens, gegen {hour}.", afternoon: "Vor allem nachmittags, gegen {hour}.",
    evening: "Vor allem abends, gegen {hour}.", night: "Vor allem nachts, gegen {hour}.",
    record: "Rekord: {time}, am {date}.", share: "Teilen", story: "Story", square: "Quadrat", copy: "Bild kopieren",
    save: "Bild speichern", copied: "Kopiert", saved: "Gespeichert",
    shareFailed: "Das Bild konnte nicht erstellt werden.", color: "Farbe {number}", thisWeek: "Diese Woche",
    theseWeeks: "Diese 4 Wochen", myYear: "Mein Jahr {year}",
    deviceNote: "Nur, was auf diesem Gerät läuft: Ein Titel zählt nach 30 Sekunden. Für alle Geräte „Gesamt“ wählen.",
  },
  es: {
    title: "Estadísticas de escucha", time: "Tiempo de escucha", plays: "Reproducciones", songs: "Canciones",
    artists: "Artistas", play: "1 reproducción", playCount: "{count} reproducciones",
    topSongs: "Canciones más escuchadas", byDay: "Por día", byHour: "Por hora",
    empty: "Nada todavía: una canción cuenta tras 30 segundos de escucha.", hours: "{hours} h {minutes} min",
    minutes: "{minutes} min", openDetails: "Ver sus estadísticas", listen: "Escuchar en Apple Music",
    openAlbum: "Abrir el álbum", openArtist: "Abrir el artista", firstPlay: "Primera escucha",
    lastPlay: "Última escucha", added: "Añadida a la biblioteca", notFound: "No encontrado en Apple Music.",
    "kind.artist": "Artista", "kind.song": "Canción", "kind.album": "Álbum", reading: "Leyendo tu biblioteca…",
    libraryError: "No se pudo leer la biblioteca de Apple Music. Los demás periodos muestran lo que suena en este dispositivo.",
    libraryNote: "Los contadores de Apple Music, todos tus dispositivos incluidos; los otros periodos cuentan lo que suena en este dispositivo.",
    week: "7 días", month: "4 semanas", all: "Siempre", wholeHours: "{hours} h", hour: "{hour} h",
    summary: "{plays} de {songs} canciones.", more: "{time} más que la semana anterior.",
    less: "{time} menos que la semana anterior.", discovered: "Has descubierto {count} artistas.",
    discoveredOne: "Has descubierto 1 artista.", inARow: "Son {days} días de música seguidos.",
    morning: "Sobre todo por la mañana, hacia las {hour}.", afternoon: "Sobre todo por la tarde, hacia las {hour}.",
    evening: "Sobre todo por la noche, hacia las {hour}.", night: "Sobre todo de madrugada, hacia las {hour}.",
    record: "Récord: {time}, el {date}.", share: "Compartir", story: "Historia", square: "Cuadrada",
    copy: "Copiar la imagen", save: "Guardar la imagen", copied: "Copiada", saved: "Guardada",
    shareFailed: "No se pudo crear la imagen.", color: "Color {number}", thisWeek: "Esta semana",
    theseWeeks: "Estas 4 semanas", myYear: "Mi {year}",
    deviceNote: "Solo lo que suena en este dispositivo: una canción cuenta tras 30 segundos. Para todos tus dispositivos, elige Siempre.",
  },
  pt: {
    title: "Estatísticas de audição", time: "Tempo de audição", plays: "Reproduções", songs: "Músicas",
    artists: "Artistas", play: "1 reprodução", playCount: "{count} reproduções", topSongs: "Músicas mais ouvidas",
    byDay: "Por dia", byHour: "Por hora", empty: "Nada ainda: uma música conta após 30 segundos de audição.",
    hours: "{hours} h {minutes} min", minutes: "{minutes} min", openDetails: "Ver as estatísticas",
    listen: "Ouvir no Apple Music", openAlbum: "Abrir o álbum", openArtist: "Abrir o artista",
    firstPlay: "Primeira audição", lastPlay: "Última audição", added: "Adicionada à biblioteca",
    notFound: "Não encontrado no Apple Music.", "kind.artist": "Artista", "kind.song": "Música", "kind.album": "Álbum",
    reading: "Lendo sua biblioteca…",
    libraryError: "Não foi possível ler a biblioteca do Apple Music. Os outros períodos mostram o que toca neste dispositivo.",
    libraryNote: "Os contadores do Apple Music, todos os seus dispositivos incluídos; os outros períodos contam o que toca neste dispositivo.",
    week: "7 dias", month: "4 semanas", all: "Sempre", wholeHours: "{hours} h", hour: "{hour}h",
    summary: "{plays} de {songs} músicas.", more: "{time} a mais que na semana anterior.",
    less: "{time} a menos que na semana anterior.", discovered: "Você descobriu {count} artistas.",
    discoveredOne: "Você descobriu 1 artista.", inARow: "São {days} dias seguidos de música.",
    morning: "Principalmente de manhã, por volta das {hour}.",
    afternoon: "Principalmente à tarde, por volta das {hour}.",
    evening: "Principalmente à noite, por volta das {hour}.",
    night: "Principalmente de madrugada, por volta das {hour}.", record: "Recorde: {time}, em {date}.",
    share: "Compartilhar", story: "Story", square: "Quadrada", copy: "Copiar a imagem", save: "Salvar a imagem",
    copied: "Copiada", saved: "Salva", shareFailed: "Não foi possível criar a imagem.", color: "Cor {number}",
    thisWeek: "Esta semana", theseWeeks: "Estas 4 semanas", myYear: "Meu {year}",
    deviceNote: "Só o que toca neste dispositivo: uma música conta após 30 segundos. Para todos os dispositivos, escolha Sempre.",
  },
  ru: {
    title: "Статистика прослушиваний", time: "Время прослушивания", plays: "Прослушивания", songs: "Песни",
    artists: "Исполнители", play: "1 прослушивание", playCount: "Прослушиваний: {count}",
    topSongs: "Самые слушаемые песни", byDay: "По дням", byHour: "По часам",
    empty: "Пока ничего: песня засчитывается после 30 секунд прослушивания.", hours: "{hours} ч {minutes} мин",
    minutes: "{minutes} мин", openDetails: "Открыть статистику", listen: "Слушать в Apple Music",
    openAlbum: "Открыть альбом", openArtist: "Открыть исполнителя", firstPlay: "Первое прослушивание",
    lastPlay: "Последнее прослушивание", added: "Добавлено в медиатеку", notFound: "Не найдено в Apple Music.",
    "kind.artist": "Исполнитель", "kind.song": "Песня", "kind.album": "Альбом", reading: "Чтение медиатеки…",
    libraryError: "Не удалось прочитать медиатеку Apple Music. Другие периоды показывают то, что играет на этом устройстве.",
    libraryNote: "Счётчики Apple Music со всех ваших устройств; остальные периоды считают то, что играет на этом устройстве.",
    week: "7 дней", month: "4 недели", all: "Всё время", wholeHours: "{hours} ч", hour: "{hour}:00",
    summary: "{plays}, песен: {songs}.", more: "На {time} больше, чем неделей раньше.",
    less: "На {time} меньше, чем неделей раньше.", discovered: "Открыто исполнителей: {count}.",
    discoveredOne: "Открыто исполнителей: 1.", inARow: "Дней музыки подряд: {days}.",
    morning: "Чаще всего утром, около {hour}.", afternoon: "Чаще всего днём, около {hour}.",
    evening: "Чаще всего вечером, около {hour}.", night: "Чаще всего ночью, около {hour}.",
    record: "Рекорд: {time}, {date}.", share: "Поделиться", story: "История", square: "Квадрат",
    copy: "Скопировать картинку", save: "Сохранить картинку", copied: "Скопировано", saved: "Сохранено",
    shareFailed: "Не удалось создать картинку.", color: "Цвет {number}", thisWeek: "Эта неделя",
    theseWeeks: "Эти 4 недели", myYear: "Мой {year}",
    deviceNote: "Только то, что играет на этом устройстве: песня засчитывается после 30 секунд. Для всех устройств выберите «Всё время».",
  },
  ja: {
    title: "再生の統計", time: "再生時間", plays: "再生回数", songs: "曲", artists: "アーティスト", play: "1回", playCount: "{count}回",
    topSongs: "よく聴く曲", byDay: "日別", byHour: "時間別", empty: "まだありません：30秒聴くと1回と数えます。", hours: "{hours}時間{minutes}分",
    minutes: "{minutes}分", openDetails: "統計を見る", listen: "Apple Musicで再生", openAlbum: "アルバムを開く",
    openArtist: "アーティストを開く", firstPlay: "初めて聴いた日", lastPlay: "最後に聴いた日", added: "ライブラリに追加した日",
    notFound: "Apple Musicで見つかりません。", "kind.artist": "アーティスト", "kind.song": "曲", "kind.album": "アルバム",
    reading: "ライブラリを読み込んでいます…", libraryError: "Apple Music のライブラリを読み込めませんでした。ほかの期間では、このデバイスで再生した曲を表示します。",
    libraryNote: "Apple Music自体の再生回数で、すべてのデバイスを含みます。ほかの期間はこのデバイスで再生したものを数えます。", week: "7日間", month: "4週間", all: "全期間",
    wholeHours: "{hours}時間", hour: "{hour}時", summary: "{songs}曲を{plays}再生。", more: "前の週より{time}多く聴きました。",
    less: "前の週より{time}少なめです。", discovered: "{count}組のアーティストに出会いました。", discoveredOne: "1組のアーティストに出会いました。",
    inARow: "続けて聴くと{days}日分の音楽です。", morning: "主に朝、{hour}ごろ。", afternoon: "主に午後、{hour}ごろ。", evening: "主に夜、{hour}ごろ。",
    night: "主に深夜、{hour}ごろ。", record: "最長記録：{date}の{time}。", share: "共有", story: "ストーリー", square: "正方形", copy: "画像をコピー",
    save: "画像を保存", copied: "コピーしました", saved: "保存しました", shareFailed: "画像を作成できませんでした。", color: "色 {number}",
    thisWeek: "今週", theseWeeks: "この4週間", myYear: "私の{year}年",
    deviceNote: "このデバイスで再生したものだけを数えます（30秒で1回）。すべてのデバイスは「全期間」を選んでください。",
  },
  zh: {
    title: "收听统计", time: "收听时长", plays: "播放次数", songs: "歌曲", artists: "艺人", play: "1 次播放", playCount: "{count} 次播放",
    topSongs: "最常听的歌曲", byDay: "按天", byHour: "按小时", empty: "还没有记录：收听 30 秒后计为一次播放。", hours: "{hours} 小时 {minutes} 分钟",
    minutes: "{minutes} 分钟", openDetails: "查看统计", listen: "在 Apple Music 中播放", openAlbum: "打开专辑", openArtist: "打开艺人",
    firstPlay: "首次收听", lastPlay: "最近收听", added: "加入资料库", notFound: "在 Apple Music 中未找到。", "kind.artist": "艺人",
    "kind.song": "歌曲", "kind.album": "专辑", reading: "正在读取资料库…", libraryError: "无法读取 Apple Music 资料库。其他时段显示在此设备上播放的内容。",
    libraryNote: "Apple Music 自己的播放次数，包含你所有的设备；其他时间段统计在此设备上播放的内容。", week: "7 天", month: "4 周", all: "全部时间",
    wholeHours: "{hours} 小时", hour: "{hour} 点", summary: "{songs} 首歌曲，{plays}。", more: "比前一周多 {time}。",
    less: "比前一周少 {time}。", discovered: "你发现了 {count} 位艺人。", discoveredOne: "你发现了 1 位艺人。", inARow: "相当于连续播放 {days} 天。",
    morning: "多在早上，{hour}左右。", afternoon: "多在下午，{hour}左右。", evening: "多在晚上，{hour}左右。", night: "多在深夜，{hour}左右。",
    record: "最高纪录：{date}，{time}。", share: "分享", story: "竖版", square: "方形", copy: "复制图片", save: "保存图片", copied: "已复制",
    saved: "已保存", shareFailed: "无法生成图片。", color: "颜色 {number}", thisWeek: "本周", theseWeeks: "这 4 周",
    myYear: "我的 {year}", deviceNote: "仅统计在此设备上播放的内容：收听 30 秒计为一次。如需所有设备，请选择“全部时间”。",
  },
  it: {
    title: "Statistiche di ascolto", time: "Tempo di ascolto", plays: "Riproduzioni", songs: "Brani",
    artists: "Artisti", play: "1 riproduzione", playCount: "{count} riproduzioni", topSongs: "Brani più ascoltati",
    byDay: "Giorno per giorno", byHour: "Ora per ora",
    empty: "Ancora nulla: i brani contano dopo 30 secondi di ascolto.", hours: "{hours} h {minutes} min",
    minutes: "{minutes} min", openDetails: "Vedi le sue statistiche", listen: "Riproduci in Apple Music",
    openAlbum: "Apri l'album", openArtist: "Apri l'artista", firstPlay: "Primo ascolto", lastPlay: "Ultimo ascolto",
    added: "Aggiunto alla libreria", notFound: "Non trovato su Apple Music.", "kind.artist": "Artista",
    "kind.song": "Brano", "kind.album": "Album", reading: "Lettura della libreria…",
    libraryError: "Non è stato possibile leggere la libreria di Apple Music. Gli altri periodi mostrano ciò che viene riprodotto su questo dispositivo.",
    libraryNote: "Le riproduzioni di Apple Music stesso, con tutti i dispositivi; gli altri periodi contano ciò che viene riprodotto su questo dispositivo.",
    week: "7 giorni", month: "4 settimane", all: "Sempre", wholeHours: "{hours} h", hour: "{hour}",
    summary: "{plays} di {songs} brani.", more: "{time} in più rispetto alla settimana prima.",
    less: "{time} in meno rispetto alla settimana prima.", discovered: "Hai scoperto {count} artisti.",
    discoveredOne: "Hai scoperto 1 artista.", inARow: "Sono {days} giorni di musica di fila.",
    morning: "Soprattutto al mattino, verso le {hour}.", afternoon: "Soprattutto nel pomeriggio, verso le {hour}.",
    evening: "Soprattutto la sera, verso le {hour}.", night: "Soprattutto di notte, verso le {hour}.",
    record: "Record: {time}, il {date}.", share: "Condividi", story: "Storia", square: "Quadrata",
    copy: "Copia l'immagine", save: "Salva l'immagine", copied: "Copiata", saved: "Salvata",
    shareFailed: "Non è stato possibile creare l'immagine.", color: "Colore {number}", thisWeek: "Questa settimana",
    theseWeeks: "Queste 4 settimane", myYear: "Il mio {year}",
    deviceNote: "Solo ciò che viene riprodotto su questo dispositivo: un brano conta dopo 30 secondi. Per tutti i dispositivi, scegli Sempre.",
  },
  ko: {
    title: "청취 통계", time: "청취 시간", plays: "재생 횟수", songs: "곡", artists: "아티스트", play: "1회 재생", playCount: "{count}회 재생",
    topSongs: "많이 들은 곡", byDay: "일별", byHour: "시간별", empty: "아직 아무것도 없습니다. 곡은 30초 이상 들어야 집계됩니다.",
    hours: "{hours}시간 {minutes}분", minutes: "{minutes}분", openDetails: "통계 보기", listen: "Apple Music에서 재생",
    openAlbum: "앨범 열기", openArtist: "아티스트 열기", firstPlay: "처음 들은 날", lastPlay: "마지막으로 들은 날", added: "보관함에 추가한 날",
    notFound: "Apple Music에서 찾을 수 없습니다.", "kind.artist": "아티스트", "kind.song": "곡", "kind.album": "앨범",
    reading: "보관함을 읽는 중…", libraryError: "Apple Music 보관함을 읽을 수 없습니다. 다른 기간은 이 기기에서 재생한 내용을 보여 줍니다.",
    libraryNote: "모든 기기를 포함한 Apple Music 자체의 재생 횟수입니다. 다른 기간은 이 기기에서 재생한 내용을 집계합니다.", week: "7일", month: "4주",
    all: "전체 기간", wholeHours: "{hours}시간", hour: "{hour}시", summary: "{songs}곡, {plays}.",
    more: "지난주보다 {time} 더 들었습니다.", less: "지난주보다 {time} 덜 들었습니다.", discovered: "새로 만난 아티스트: {count}명.",
    discoveredOne: "새로 만난 아티스트: 1명.", inARow: "쉬지 않고 {days}일 동안 들은 셈입니다.", morning: "주로 아침, {hour}쯤.",
    afternoon: "주로 오후, {hour}쯤.", evening: "주로 저녁, {hour}쯤.", night: "주로 밤늦게, {hour}쯤.",
    record: "최고 기록: {date}, {time}.", share: "공유", story: "스토리", square: "정사각형", copy: "이미지 복사", save: "이미지 저장",
    copied: "복사했습니다", saved: "저장했습니다", shareFailed: "이미지를 만들지 못했습니다.", color: "색상 {number}", thisWeek: "이번 주",
    theseWeeks: "최근 4주", myYear: "나의 {year}년",
    deviceNote: "이 기기에서 재생한 내용만 표시합니다. 곡은 30초 후에 집계됩니다. 모든 기기를 보려면 전체 기간을 선택하세요.",
  },
});
const t = (key, values) => Ampify.i18n.t(key, values);
const number = (value) => Ampify.i18n.number(value);
const playCount = (count) => (count === 1 ? t("play") : t("playCount", { count: number(count) }));

const TICK_MS = 5000;
const SAVE_MS = 60000;  // the counts are written this often, and as soon as a play counts: not at every tick
const LIBRARY_MS = 300000;  // a page opened this long after the last reading of the library reads it again
const PLAY_AFTER_MS = 30000;
const RESTART_MS = 15000;  // a song back under this position, from further on, is played again
const KEEP_DAYS = 28;
const KEEP_TOTALS = 1100;  // days whose listening time alone is kept: the calendars of the last two years, whole
const TOP = 5;
const DETAIL_SONGS = 16;
const MAX_SONGS_PER_DAY = 400;  // a day of non-stop listening is far below this
const MAX_SONGS_IN_ALL = 20000;  // keeps the storage small; past it, only songs already counted grow
const KEPT_SONGS = 1000;  // never fewer than this since the start, to make room
const DAY_MS = 86400000;
const HOUR_MS = 3600000;
const noHours = () => Array.from({ length: 24 }, () => 0);
const sumOf = (songs, field) => songs.reduce((sum, song) => sum + song[field], 0);
const yearOf = (time) => String(new Date(time).getFullYear());

// Storage: days["YYYY-MM-DD"] = { songs: { key: { title, artist, album, plays, ms } }, hours: [24 ms] }, the 28 last
// days; all = { songs: {...}, hours: [24 ms] }, since the start, each song with years["2026"] = [plays, ms];
// years["2026"] = [24 ms]; totals["YYYY-MM-DD"] = ms. Days kept before 0.2 have no hours nor albums.
let days = Ampify.storage.get("days", {});
let all = Ampify.storage.get("all", { songs: {} });
let years = Ampify.storage.get("years", {});
let totals = Ampify.storage.get("totals", null);
let current = null;  // { key, title, artist, album, heardMs, counted }
let savedAt = 0;
let revision = 0;    // grows with every change of the counts, which the open page reads again

// The local date, so a day starts at midnight on this PC: "YYYY-MM-DD", which sorts like the dates.
function dayName(time) {
  const date = new Date(time);
  const two = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// The day so many days ago, by the calendar: the day the clocks change has 23 or 25 hours.
function dayBack(count) {
  const now = new Date(Date.now());
  return dayName(new Date(now.getFullYear(), now.getMonth(), now.getDate() - count));
}

// The counts kept before 1.2 say nothing of the years nor of the days older than four weeks: a song goes to the year it
// was first heard in, the hours to the year of the first song.
function readOlderCounts() {
  if (totals) return;
  totals = Object.fromEntries(Object.entries(days).map(([name, bucket]) => [name, sumOf(Object.values(bucket.songs), "ms")]));
  const songs = Object.entries(all.songs);
  if (songs.length === 0) return;
  // A song counted before 1.1 has no date: it goes with the oldest listen known, not with the day of the update.
  const known = songs.map(([, song]) => song.first || song.last).concat(Object.keys(days).map((name) => new Date(name + "T12:00").getTime()));
  const first = Math.min(Date.now(), ...known.filter((time) => time > 0));
  all = { ...all, songs: Object.fromEntries(songs.map(([key, song]) =>
    [key, { ...song, years: { [yearOf(song.first || song.last || first)]: [song.plays, song.ms] } }])) };
  years = { [yearOf(first)]: all.hours || noHours() };
  save();
}

const withHour = (hours, ms) => (hours || noHours()).map((value, hour) => (hour === new Date().getHours() ? value + ms : value));

function add(bucket, song, plays, ms, limit) {
  const known = bucket.songs[song.key];
  if (!known && Object.keys(bucket.songs).length >= limit) return bucket;
  const entry = known || { title: song.title, artist: song.artist, album: song.album, plays: 0, ms: 0 };
  const now = Date.now();
  // first and last: when it was heard first and last (songs counted before 1.1 have no first).
  const heard = { ...entry, album: song.album || entry.album, plays: entry.plays + plays, ms: entry.ms + ms,
                  first: entry.first || now, last: now };
  return { ...bucket, songs: { ...bucket.songs, [song.key]: heard }, hours: withHour(bucket.hours, ms) };
}

function addToYear(song, plays, ms) {
  const year = yearOf(Date.now());
  years = { ...years, [year]: withHour(years[year], ms) };
  const entry = all.songs[song.key];
  if (!entry) return;
  const [playsBefore, msBefore] = (entry.years || {})[year] || [0, 0];
  const counted = { ...entry, years: { ...entry.years, [year]: [playsBefore + plays, msBefore + ms] } };
  all = { ...all, songs: { ...all.songs, [song.key]: counted } };
}

const since = (kept, oldest) => Object.fromEntries(Object.entries(kept).filter(([name]) => name >= oldest));

function record(song, plays, ms) {
  const day = dayName(Date.now());
  days = { ...since(days, dayBack(KEEP_DAYS)), [day]: add(days[day] || { songs: {} }, song, plays, ms, MAX_SONGS_PER_DAY) };
  totals = { ...since(totals, dayBack(KEEP_TOTALS)), [day]: (totals[day] || 0) + ms };
  all = add(all, song, plays, ms, MAX_SONGS_IN_ALL);
  addToYear(song, plays, ms);
  revision += 1;
  if (plays > 0 || Date.now() - savedAt >= SAVE_MS) save();
}

// Ampify keeps 1 MB for one element. Once that is full, the songs played least and longest ago make room, then the
// oldest day.
function save() {
  savedAt = Date.now();
  for (;;) {
    try {
      Ampify.storage.set("all", all);
      Ampify.storage.set("days", days);
      Ampify.storage.set("years", years);
      Ampify.storage.set("totals", totals);  // last: without it, the older counts are read again
      return;
    } catch (error) {
      if (error.name !== "QuotaExceeded" || !lighten()) throw error;
    }
  }
}

function lighten() {
  const today = Date.now() - DAY_MS;
  const songs = Object.entries(all.songs);
  if (songs.length > KEPT_SONGS) {
    const rank = ([, song]) => [song.last > today ? 1 : 0, song.plays, song.last || 0];
    songs.sort((a, b) => {
      const [left, right] = [rank(a), rank(b)];
      return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
    });
    all = { ...all, songs: Object.fromEntries(songs.slice(Math.ceil(songs.length / 10))) };
    return true;
  }
  const names = Object.keys(days).sort();
  if (names.length < 2) return false;
  days = Object.fromEntries(names.slice(1).map((name) => [name, days[name]]));
  return true;
}

function tick() {
  const state = Ampify.player.state();
  const track = state && state.track;
  if (!state || !state.playing || !track || !track.title) return;
  const key = track.id || track.title + "\n" + track.artist;
  const position = state.positionMs || 0;
  // Back at its start without a new queue entry (repeat one, or Previous): Apple sends no track change, yet it is a
  // new play.
  const restarted = current && current.key === key && position + TICK_MS < current.positionMs && position < RESTART_MS;
  if (!current || current.key !== key || restarted) {
    current = { key, title: track.title, artist: track.artist || "", album: track.album || "", heardMs: 0, counted: false };
  }
  current.positionMs = position;
  current.heardMs += TICK_MS;
  const counts = !current.counted && current.heardMs >= PLAY_AFTER_MS;
  if (counts) current.counted = true;
  record(current, counts ? 1 : 0, TICK_MS);
}

// A new entry of the queue is a new play, even of the same song.
Ampify.player.on("trackchange", () => (current = null));
readOlderCounts();

// --- Sums over a period ----------------------------------------------------------------------------------------------

// "week", "month", a year such as "2026", or "all".
const isYear = (period) => /^\d{4}$/.test(period);
const periodLabel = (period) => (isYear(period) ? period : t(period));

// This year, and the one before for as long as its counts are kept.
function periods() {
  const year = Number(yearOf(Date.now()));
  return ["week", "month", ...[year, year - 1].map(String).filter((name) => name === String(year) || years[name]), "all"];
}

// The days of the week or of the 4 weeks, newest last.
const dayNames = (count) => Array.from({ length: count }, (_, index) => dayBack(count - 1 - index));
const daysOf = (period) => dayNames(period === "week" ? 7 : KEEP_DAYS);

// Apple Music's own counts, from its library: every play it knows of, on every device that syncs it. Read when a page
// opens, then kept for LIBRARY_MS, the last reading shown meanwhile; null until read, [] when the library cannot be
// read, which the next page tries again. Pages opened during the read share it.
let library = null;
let played = [];  // its songs with a play, the same list until the next reading
let libraryAt = 0;
let libraryFailed = false;
let libraryRead = null;

function readLibrary(done) {
  if (library !== null && !libraryFailed && Date.now() - libraryAt < LIBRARY_MS) return done();
  libraryRead = libraryRead || Ampify.library.tracks().then(
    (tracks) => {
      // Every track, played or not, for the details of a song counted on this device; the tops keep the played ones.
      library = tracks.map((track) => ({
        id: track.persistentId || "", title: track.title, artist: track.artist, album: track.album, albumArtist: track.albumArtist || "",
        year: track.year || 0, genre: track.genre || "", durationMs: track.durationMs || 0,
        plays: track.playCount || 0, ms: (track.playCount || 0) * (track.durationMs || 0),
        last: track.lastPlayed || 0, added: track.dateAdded || 0,
      }));
      played = library.filter((song) => song.plays > 0);
      libraryFailed = false;
      libraryAt = Date.now();
      libraryRead = null;
      revision += 1;
    },
    (error) => {
      Ampify.log("library not read: " + error);
      libraryRead = null;
      if (library !== null && !libraryFailed) return;  // the last reading stays, and the next page tries again
      library = [];
      libraryFailed = true;
      revision += 1;
    });
  libraryRead.then(done);
}

function songsOfDays(names) {
  const merged = {};
  const hours = noHours();
  for (const name of names) {
    const bucket = days[name];
    if (!bucket) continue;
    (bucket.hours || []).forEach((ms, hour) => (hours[hour] += ms));
    for (const [key, song] of Object.entries(bucket.songs)) {
      const known = merged[key] || { ...song, plays: 0, ms: 0 };
      merged[key] = { ...known, plays: known.plays + song.plays, ms: known.ms + song.ms };
    }
  }
  return { songs: Object.values(merged), hours };
}

// Apple does not say at what time songs played: the hours of all time are this PC's.
function summaryOf(period) {
  if (period === "week" || period === "month") return songsOfDays(daysOf(period));
  const counted = Object.values(all.songs);
  if (isYear(period)) {
    const songs = counted.filter((song) => song.years && song.years[period])
      .map((song) => ({ ...song, plays: song.years[period][0], ms: song.years[period][1] }));
    return { songs, hours: years[period] || noHours() };
  }
  return { songs: played.length > 0 ? played : counted, hours: all.hours || noHours() };
}

// The most listened first, grouped by `keyOf`; a group takes the names of its most listened song.
function ranked(songs, keyOf) {
  const groups = new Map();
  for (const song of songs) {
    const key = keyOf(song);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { key, plays: 0, ms: 0, best: song });
    const group = groups.get(key);  // changed in place: a copy for each song of a library takes long
    group.plays += song.plays;
    group.ms += song.ms;
    if (song.ms > group.best.ms) group.best = song;
  }
  return [...groups.values()].sort((a, b) => b.ms - a.ms);
}

// "A & B", "A, B", "A feat. B": A. An album whose songs have different guests stays one album.
const firstCredited = (artist) => String(artist || "").split(/\s*(?:&|,|\bfeat\.?|\bft\.?)\s*/i)[0];
// An answer worked out once for each text: a library has far fewer artists and albums than songs.
function remembered(answer) {
  const known = new Map();
  return (text) => {
    if (!known.has(text)) known.set(text, answer(text));
    return known.get(text);
  };
}
function albumKeys() {
  const first = remembered((artist) => firstCredited(artist).toLowerCase());
  return (song) => song.album && song.album + "\n" + first(song.albumArtist || song.artist);
}

const topArtists = (songs, count) => ranked(songs, (song) => song.artist).slice(0, count)
  .map((group) => ({ kind: "artist", name: group.key, plays: group.plays, ms: group.ms }));
const topAlbums = (songs, count) => ranked(songs, albumKeys()).slice(0, count)
  .map((group) => ({ kind: "album", name: group.best.album, artist: group.best.albumArtist || group.best.artist, plays: group.plays, ms: group.ms }));
// Sorted as they come rather than all at the end: only a few of a whole library are kept.
function topSongs(songs, count) {
  const order = (a, b) => b.plays - a.plays || b.ms - a.ms;
  const top = [];
  for (const song of songs) {
    if (!(song.plays > 0) || (top.length === count && order(song, top[count - 1]) >= 0)) continue;
    top.push(song);
    top.sort(order);
    if (top.length > count) top.pop();
  }
  return top;
}

// The artists first heard during the last 4 weeks: neither counted before on this PC, nor in the library already. null
// while the counts are too young to tell.
function discoveries() {
  const from = Date.parse(dayBack(KEEP_DAYS - 1) + "T00:00");
  const firsts = new Map();
  const heard = (artist, time) => artist && time && firsts.set(artist, Math.min(time, firsts.get(artist) || Infinity));
  for (const song of Object.values(all.songs)) heard(song.artist, song.first || 1);
  if (![...firsts.values()].some((time) => time < from)) return null;
  for (const song of library || []) if (firsts.has(song.artist)) heard(song.artist, song.added);  // added, never played: not met
  return [...firsts.values()].filter((time) => time >= from).length;
}

function duration(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return t("minutes", { minutes });
  return t("hours", { hours: number(Math.floor(minutes / 60)), minutes: minutes % 60 });
}

// The same in a few signs, for large type: the minutes say nothing past ten hours.
const total = (ms) => (ms < 10 * HOUR_MS ? duration(ms) : t("wholeHours", { hours: number(Math.floor(ms / HOUR_MS)) }));

const songTotal = (names) => names.reduce((sum, name) => sum + (totals[name] || 0), 0);

// What the total means: against the week before, the artists met, or how long that is without a pause.
function remark(period, listened) {
  if (period === "month") {
    const met = discoveries();
    return met ? (met === 1 ? t("discoveredOne") : t("discovered", { count: number(met) })) : "";
  }
  if (period === "week") {
    const before = songTotal(Array.from({ length: 7 }, (_, index) => dayBack(7 + index)));
    const more = songTotal(daysOf("week")) - before;
    if (!before || Math.abs(more) < HOUR_MS / 2) return "";
    return t(more > 0 ? "more" : "less", { time: total(Math.abs(more)) });
  }
  const inARow = Math.round(listened / DAY_MS);
  return inARow >= 2 ? t("inARow", { days: number(inARow) }) : "";
}

// The totals and the tops of a list of songs. Kept for the last list: the library's stays the same between two readings,
// while the page is drawn again every 30 seconds.
let summed = { of: null, sums: null };
function sumsOf(songs) {
  if (summed.of !== songs) {
    summed = { of: songs, sums: {
      listened: sumOf(songs, "ms"), plays: sumOf(songs, "plays"), songCount: songs.filter((song) => song.plays > 0).length,
      artists: topArtists(songs, TOP), albums: topAlbums(songs, WALL), songs: topSongs(songs, TOP),
    } };
  }
  return summed.sums;
}

// Everything the page shows of a period.
function viewOf(period) {
  const { songs, hours } = summaryOf(period);
  const sums = sumsOf(songs);
  return { period, hours, ...sums, remark: remark(period, sums.listened) };
}

// --- Artworks --------------------------------------------------------------------------------------------------------

// What Apple's catalog has under a name, { artwork, url, color }, or null: kept 30 days, so the page opens with its
// pictures. An answer that did not come (no network) is asked again by the next page.
const PICTURE_SIZE = 600;
const PICTURE_DAYS = 30;
const MAX_PICTURES = 500;
const ASKED_AT_ONCE = 3;  // of the 4 requests an element may have
let pictures = Ampify.cache.get("covers", {});  // "pictures" before 1.2, without those of one's own files
let waiting = [];
let asking = 0;
let unanswered = new Set();
let onPictures = null;  // the open page, told when some arrived

const pictureKey = ({ kind, name, artist }) => [kind, name, artist || ""].join("\n");
// Nothing for one Apple has no artwork of: it is drawn as one it does not know.
const pictureOf = (target) => {
  const { found } = pictures[pictureKey(target)] || {};
  return found && found.artwork ? found : null;
};
// The same artwork at the size it is shown at: a row of 46 pixels does not load a cover of 600.
const sized = (url, side) => url.replace(`${PICTURE_SIZE}x${PICTURE_SIZE}`, `${side}x${side}`);

function askPictures(targets) {
  const old = Date.now() - PICTURE_DAYS * DAY_MS;
  for (const target of targets) {
    const key = pictureKey(target);
    const known = pictures[key];
    if ((known && known.at > old) || unanswered.has(key) || waiting.some((other) => pictureKey(other) === key)) continue;
    waiting.push(target);
  }
  while (asking < ASKED_AT_ONCE && waiting.length > 0) askNext(waiting.shift());
}

// The cover Apple Music keeps for a file of one's own, which its catalog does not have; null without one.
async function ownPicture({ kind, name, artist }) {
  if (kind === "artist") return null;
  await new Promise(readLibrary);
  const song = library.find((track) => track.id && [track.artist, track.albumArtist].includes(artist) &&
    (kind === "album" ? track.album : track.title) === name);
  const artwork = song ? await Ampify.library.artwork(song.id) : "";
  return artwork ? { artwork, url: "" } : null;
}

function askNext(target) {
  const key = pictureKey(target);
  asking += 1;
  unanswered.add(key);  // while it is asked, and after a failure
  Ampify.music.find({ kind: target.kind, name: target.name, artist: target.artist || "" }, { size: PICTURE_SIZE })
  .then((found) => (found && found.artwork ? found : ownPicture(target))).then((found) => {
    unanswered.delete(key);
    const kept = Object.entries(pictures).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_PICTURES - 1);
    pictures = { ...Object.fromEntries(kept), [key]: { at: Date.now(), found } };
  }, (error) => Ampify.log("no artwork: " + error.message)).then(() => {
    asking -= 1;
    if (waiting.length > 0) return askPictures([]);
    if (asking === 0) Ampify.cache.set("covers", pictures);
    if (onPictures) onPictures();
  });
}

// A song wears the cover of its album.
const coverTarget = (song) => (song.album ? { kind: "album", name: song.album, artist: song.albumArtist || song.artist }
  : { kind: "song", name: song.title, artist: song.artist });

// --- The page --------------------------------------------------------------------------------------------------------

// The interface refuses a whole page over one text of more than 500 characters, and a file of one's own may carry a
// title that long: what is drawn is cut, what is counted and searched is not.
const MAX_SHOWN_TEXT = 200;
const short = (text) => {
  const chars = Array.from(String(text || ""));
  return chars.length > MAX_SHOWN_TEXT ? chars.slice(0, MAX_SHOWN_TEXT).join("") + "…" : chars.join("");
};

const CLEAR = "#00000000";
const FAINT = "#2B808080";  // over a light page as over a dark one
const NO_COVER = ["#5A2338", "#1F3D66", "#7A3412", "#24452F", "#4A3B78"];
const WALL = 14;  // albums: a large one, 4 medium, 9 small
const WALL_GAP = 4;
const NARROW = 320;  // under this, two columns become one
const COUNT_MS = 700;
const COUNT_STEP_MS = 30;

// The total, which runs to its value when the period changes.
function Total({ ms }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const [start, from] = [Date.now(), shown];
    const timer = setInterval(() => {
      const done = Math.min(1, (Date.now() - start) / COUNT_MS);
      setShown(from + (ms - from) * (1 - (1 - done) ** 3));
      if (done === 1) clearInterval(timer);
    }, COUNT_STEP_MS);
    return () => clearInterval(timer);
  }, [ms]);
  return h(Text, { size: 84, weight: 700, wrap: false }, total(shown));
}

function Headline({ view }) {
  const summary = view.songCount > 1 ? t("summary", { plays: playCount(view.plays), songs: number(view.songCount) }) : playCount(view.plays);
  return h("row", { gap: 32 },
    h(Total, { ms: view.listened }),
    h("stack", { gap: 2, grow: true, valign: "center" },
      h(Text, { size: 16, weight: 600, wrap: true }, summary),
      view.remark ? h(Text, { size: 16, wrap: true, variant: "caption" }, view.remark) : null));
}

// A tile without a cover takes a colour of its own, always the same.
const colorOf = (name) => NO_COVER[Array.from(name).reduce((sum, char) => (sum * 31 + char.codePointAt(0)) % 997, 7) % NO_COVER.length];

// An album of the wall. The large and medium ones say their name; the small ones under the pointer.
function Tile({ album, order, named, side }) {
  const found = pictureOf(album);
  const label = short(album.name) + (album.artist ? ", " + short(album.artist) : "");
  const click = { onClick: () => openDetail(album), tooltip: label + "\n" + duration(album.ms) };
  const cover = found ? h("image", { src: sized(found.artwork, side), label, ratio: 1, cornerRadius: 6, fit: "cover", ...click })
    : h(Card, { ratio: 1, cornerRadius: 6, padding: 10, background: colorOf(album.name), ...click },
        named ? null : h(Text, { size: 11, weight: 600, color: "#FFFFFF", maxLines: 3 }, short(album.name)));
  return h("layer", { background: FAINT, cornerRadius: 6, enter: `rise 400ms ${order * 30}ms` }, cover,
    named ? h("stack", { inert: true, valign: "end", gap: 0, padding: "28,12,10,12", cornerRadius: 6, background: "linear-gradient(#00000000, #D9000000)" },
      h(Text, { size: named, weight: 600, color: "#FFFFFF", maxLines: 1 }, short(album.name)),
      h(Text, { size: 12, color: "#CCFFFFFF", maxLines: 1 }, duration(album.ms))) : null);
}

// The albums, by the room they take in your listening: one large, 4 medium, 9 small, as many as there are.
function Wall({ view }) {
  const tile = (album, order, named, side) => h(Tile, { key: view.period + pictureKey(album), album, order, named, side });
  const { albums } = view;
  if (albums.length < TOP) return h("grid", { columns: 4, gap: WALL_GAP }, ...albums.map((album, order) => tile(album, order, 14, 400)));
  return h("grid", { columns: albums.length < WALL ? 2 : 3, gap: WALL_GAP },
    tile(albums[0], 0, 17, 800),
    h("grid", { columns: 2, gap: WALL_GAP }, ...albums.slice(1, 5).map((album, index) => tile(album, index + 1, 13, 400))),
    albums.length < WALL ? null
      : h("grid", { columns: 3, gap: WALL_GAP }, ...albums.slice(5, WALL).map((album, index) => tile(album, index + 5, 0, 300))));
}

// One line of a list. A click opens its page.
function Line({ rank, target, picture, round, name, note, share, detail, order }) {
  const found = picture && pictureOf(picture);
  const look = { width: 46, height: 46, cornerRadius: round ? 23 : 5 };
  return h(Card, { padding: "7,8,7,8", background: CLEAR, onClick: () => openDetail(target), tooltip: t("openDetails"), enter: `rise 300ms ${order * 40}ms` },
    h("row", { gap: 12 },
      h("stack", { width: 20, valign: "center" }, h(Text, { variant: "caption" }, String(rank))),
      picture ? (found ? h("image", { src: sized(found.artwork, 120), label: "", fit: "cover", ...look }) : h("stack", { background: FAINT, ...look })) : null,
      h("stack", { grow: true, gap: share === undefined ? 0 : 6, valign: "center" },
        h(Text, { size: 14, weight: 600, maxLines: 1 }, short(name)),
        share === undefined ? (note ? h(Text, { variant: "caption", maxLines: 1 }, short(note)) : null)
          : h("progress", { value: share, max: 100, enter: `grow-right 700ms ${order * 40}ms` })),
      h(Text, { variant: "caption", valign: "center", wrap: false }, detail)));
}

const Titled = ({ title, children }) => h("stack", { gap: 10, valign: "start" }, h(Text, { size: 18, weight: 600 }, title), children);

function Lists({ view }) {
  const most = view.artists.length ? view.artists[0].ms : 1;
  return h("grid", { columns: 2, minColumn: NARROW, gap: 32 },
    h(Titled, { title: t("artists") }, h("stack", { gap: 0 }, ...view.artists.map((artist, index) => h(Line, {
      key: view.period + short(artist.name), rank: index + 1, order: index, target: artist, picture: artist, round: true, name: artist.name,
      share: (artist.ms / most) * 100, detail: duration(artist.ms) })))),
    h(Titled, { title: t("songs") }, h("stack", { gap: 0 }, ...view.songs.map((song, index) => h(Line, {
      key: view.period + short(song.title + song.artist), rank: index + 1, order: index, target: songTarget(song), picture: coverTarget(song),
      name: song.title, note: song.artist, detail: playCount(song.plays) })))));
}

const songTarget = (song) => ({ kind: "song", name: song.title, artist: song.artist });

// --- When ------------------------------------------------------------------------------------------------------------

const CHART_HEIGHT = 112;
const PEAK = 0.85;  // of the highest: the bars in the accent colour

// "9 PM" in English, "21 h", "21 Uhr", "21:00" as the language says it.
const hourName = (hour) => (Ampify.i18n.language === "en" ? (hour % 12 || 12) + (hour < 12 ? " AM" : " PM") : t("hour", { hour }));

// A column chart: one node per bar, and a few labels under it, each over an equal share of the bars (the interface
// takes 300 nodes at most).
function Bars({ id, values, tips, labels }) {
  const highest = Math.max(1, ...values);
  const step = Math.round(340 / values.length);
  return h("stack", { gap: 6 },
    h("row", { gap: 4, height: CHART_HEIGHT },
      ...values.map((value, index) => h("stack", {
        key: id + index, grow: true, valign: "end", cornerRadius: 3, tooltip: tips[index],
        height: Math.max(3, Math.round((value / highest) * CHART_HEIGHT)),
        background: value > highest * PEAK ? "accent" : FAINT,
        enter: `grow-up 700ms ${index * step}ms`,
      }))),
    h("row", null, ...labels.map((label, index) => h(Text, { key: String(index), grow: true, size: 11, variant: "caption", maxLines: 1 }, label))));
}

const partOfDay = (hour) => (hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : hour >= 18 && hour < 23 ? "evening" : "night");

// The hour with the most listening around it.
function busiestHour(hours) {
  const around = (hour) => hours[(hour + 23) % 24] + 2 * hours[hour] + hours[(hour + 1) % 24];
  return hours.reduce((best, _, hour) => (around(hour) > around(best) ? hour : best), 0);
}

function HoursChart({ view }) {
  const hour = busiestHour(view.hours);
  return h(Titled, { title: t("byHour") },
    h(Bars, { id: view.period, values: view.hours, tips: view.hours.map((ms, index) => hourName(index) + "\n" + duration(ms)),
              labels: [0, 6, 12, 18].map(hourName) }),
    h(Text, { variant: "caption", wrap: true }, t(partOfDay(hour), { hour: hourName(hour) })));
}

// The week and the 4 weeks, a bar a day; the week names each day, the 4 weeks the first of each week.
function DaysChart({ view }) {
  const names = daysOf(view.period);
  return h(Titled, { title: t("byDay") },
    h(Bars, { id: view.period, values: names.map((name) => totals[name] || 0),
              tips: names.map((name) => Ampify.i18n.date(name + "T12:00") + "\n" + duration(totals[name] || 0)),
              labels: names.filter((_, index) => view.period === "week" || index % 7 === 0).map((name) => String(Number(name.slice(8)))) }));
}

const WEEKS = 53;
const FEWEST_WEEKS = 26;  // a young count does not stretch a few days over the page
const CALENDAR_SHAPE = 4.5;  // width over height
const [DAY_SIDE, DAY_GAP, DAY_CORNER] = [50, 8, 7];  // a day of the drawing
const [DAYS_IN_PATH, DAYS_IN_ICON] = [50, 100];  // a path holds 4,000 characters, an icon 8,000
const LEVELS = [0.3, 0.55, 0.78, 1];  // of the accent, from a little listening to the most

// The weeks from the first day counted, Monday first: [[day names]], "" for a day that is not drawn. Those of a year
// stay in it: early in January, the months to come make its width.
function calendarWeeks(period) {
  const past = isYear(period) && period !== yearOf(Date.now());
  const last = past ? new Date(Number(period), 11, 31) : new Date(Date.now());
  const monday = (date, weeks) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7) - weeks * 7);
  const oldest = Object.keys(totals).sort()[0] || dayName(last);
  let count = FEWEST_WEEKS;
  while (count < WEEKS && dayName(monday(last, count - 1)) > oldest) count += 1;
  let first = monday(last, count - 1);
  let [start, end] = ["", dayName(last)];
  if (isYear(period) && dayName(first) < period + "-01-01") {
    start = period + "-01-01";
    first = monday(new Date(Number(period), 0, 1), 0);
    const passed = Math.round((monday(last, 0) - first) / (7 * DAY_MS)) + 1;
    count = Math.max(FEWEST_WEEKS, passed);
    if (count > passed) end = period + "-12-31";
  }
  return Array.from({ length: count }, (_, week) => Array.from({ length: 7 }, (_, day) =>
    dayName(new Date(first.getFullYear(), first.getMonth(), first.getDate() + week * 7 + day))).map((name) => (name >= start && name <= end ? name : "")));
}

// Every day of the year as a rounded square: a drawing for the days without music, and one for each level.
function Calendar({ view }) {
  const weeks = calendarWeeks(view.period);
  const highest = Math.max(1, ...weeks.flat().map((name) => totals[name] || 0));
  const levelOf = (ms) => (ms > 0 ? Math.min(LEVELS.length, Math.ceil((ms / highest) * LEVELS.length)) : 0);
  // Whole numbers keep the drawing short. Its sides, then its corners, are what is left between two days.
  const step = Math.round((CALENDAR_SHAPE * 7 * DAY_SIDE) / weeks.length);
  const [across, down, r] = [step - DAY_GAP - 2 * DAY_CORNER, DAY_SIDE - DAY_GAP - 2 * DAY_CORNER, DAY_CORNER];
  const square = `h${across}q${r} 0 ${r} ${r}v${down}q0 ${r}-${r} ${r}h-${across}q-${r} 0-${r}-${r}v-${down}q0-${r} ${r}-${r}z`;
  const cell = (week, day) => `M${week * step + r} ${day * DAY_SIDE}${square}`;
  const drawn = Array.from({ length: LEVELS.length + 1 }, () => []);
  weeks.forEach((names, week) => names.forEach((name, day) => name && drawn[levelOf(totals[name] || 0)].push(cell(week, day))));
  const inParts = (cells, size) => cells.flatMap((_, index) => (index % size ? [] : [cells.slice(index, index + size)]));
  const svg = (cells) => `<svg viewBox="0 0 ${weeks.length * step} ${7 * DAY_SIDE}">`
    + inParts(cells, DAYS_IN_PATH).map((part) => `<path d="${part.join("")}"/>`).join("") + "</svg>";
  const shown = weeks.map((names) => names.filter(Boolean));
  const record = shown.flat().reduce((best, name) => ((totals[name] || 0) > (totals[best] || 0) ? name : best));
  return h(Titled, { title: t("byDay") },
    h("stack", { gap: 6 },
      h("layer", null,
        ...drawn.flatMap((cells, level) => inParts(cells, DAYS_IN_ICON).map((part, index) => h("icon", {
          key: view.period + level + "." + index, icon: svg(part), align: "stretch", color: level ? "accent" : "#808080", opacity: level ? LEVELS[level - 1] : 0.17,
          enter: `fade 500ms ${level * 90}ms` }))),
        h("row", { gap: 0, valign: "stretch" }, ...shown.map((names) => h("stack", { key: names[0], grow: true, valign: "stretch", background: CLEAR,
          tooltip: Ampify.i18n.date(names[0] + "T12:00") + " – " + Ampify.i18n.date(names[names.length - 1] + "T12:00") + "\n" + duration(songTotal(names)) })))),
      h("row", null, h(Text, { size: 11, variant: "caption", grow: true }, Ampify.i18n.date(shown[0][0] + "T12:00")),
        h(Text, { size: 11, variant: "caption" }, Ampify.i18n.date(shown[shown.length - 1].slice(-1)[0] + "T12:00")))),
    h(Text, { variant: "caption", wrap: true }, t("record", { time: duration(totals[record] || 0), date: Ampify.i18n.date(record + "T12:00") })));
}

function When({ view }) {
  if (!view.hours.some((ms) => ms > 0)) return null;  // nothing played on this PC yet
  const byDay = view.period === "week" || view.period === "month" ? DaysChart : Calendar;
  // The days of a year long past are no longer kept, and those before 1.2 never were.
  const known = !isYear(view.period) || Object.keys(totals).some((name) => name.startsWith(view.period));
  return h("grid", { columns: 2, minColumn: NARROW, gap: 32 }, h(HoursChart, { view }), known ? h(byDay, { view }) : null);
}
// --- The picture to share --------------------------------------------------------------------------------------------

const SHARE_POPUP = "share";
const SHARE_WIDTH = 1080;
const SHAPES = { story: { height: 1920, artists: TOP, size: 187 }, square: { height: 1080, artists: 0, size: 122 } };
const SHARE_COLORS = ["#5A2338", "#1F3D66", "#7A3412", "#24452F", "#161618"];
const COVER = 1200;
const BRIGHTEST = 120;  // of 255, the brightest channel white text stays readable over

// The liveliest dark colour of the first cover, dark enough for white text: the picture matches its albums. null
// without a cover, or when it does not load. Of Apple's covers alone: a colour is not read in a file of one's own.
async function coverColor(albums) {
  const found = albums.map(pictureOf).find((picture) => picture && picture.artwork.startsWith("https://"));
  if (!found) return null;
  const { DARK_VIBRANT } = await Ampify.color.fromArtwork(sized(found.artwork, 100));
  const values = [1, 3, 5].map((at) => parseInt(DARK_VIBRANT.slice(at, at + 2), 16));
  const scale = Math.min(1, BRIGHTEST / Math.max(1, ...values));
  return "#" + values.map((value) => Math.round(value * scale).toString(16).padStart(2, "0")).join("").toUpperCase();
}

const shareTitle = (period) => (isYear(period) ? t("myYear", { year: period }) : t({ week: "thisWeek", month: "theseWeeks", all: "all" }[period]));

// The covers at the top, the first one twice as large: 6 in a story, 3 in a square, one alone when there are fewer.
function mosaic(covers, story) {
  const cell = SHARE_WIDTH / 3;
  const places = [[0, 0, 2], [2, 0, 1], [2, 1, 1], ...(story ? [[0, 2, 1], [1, 2, 1], [2, 2, 1]] : [])];
  const count = covers.length >= places.length ? places.length : covers.length >= 3 ? 3 : Math.min(1, covers.length);
  if (count === 0) return { items: [], bottom: story ? 700 : 340 };
  if (count === 1) return { items: [{ image: covers[0], width: SHARE_WIDTH, height: story ? SHARE_WIDTH : 2 * cell }], bottom: story ? SHARE_WIDTH : 2 * cell };
  const items = places.slice(0, count).map(([x, y, size], index) => ({ image: covers[index], x: x * cell, y: y * cell, width: size * cell, height: size * cell }));
  return { items, bottom: count > 3 ? 3 * cell : 2 * cell };
}

// What Ampify.picture draws: the covers, the total, the artists, and what the picture is.
function poster(view, shape, background) {
  const { height, artists, size } = SHAPES[shape];
  const covers = view.albums.map(pictureOf).filter(Boolean).map((found) => sized(found.artwork, COVER));
  const { items, bottom } = mosaic(covers, shape === "story");
  const [left, width] = [65, SHARE_WIDTH - 130];
  const names = view.artists.slice(0, artists).map((artist, index) =>
    ({ text: short(artist.name), x: left, y: bottom + size * 1.55 + index * 82, width, size: 54, weight: 600, color: "#FFFFFF" }));
  return {
    width: SHARE_WIDTH, height, background,
    items: [...items,
      { text: total(view.listened), x: left - 4, y: bottom + 24, width, size, weight: 700, spacing: size * -0.035, color: "#FFFFFF" },
      ...names,
      { text: shareTitle(view.period), x: left, y: height - 104, width: width * 0.75, size: 42, color: "#D6FFFFFF" },
      { text: "Ampify", x: left + width * 0.75, y: height - 104, width: width * 0.25, size: 42, align: "right", color: "#D6FFFFFF" }],
  };
}

function Swatch({ color, index, chosen, onClick }) {
  return h("stack", { padding: 3, width: 36, height: 36, cornerRadius: 18, background: chosen ? "accent" : CLEAR },
    h(Card, { padding: 0, width: 30, height: 30, cornerRadius: 15, background: color, onClick, tooltip: t("color", { number: index + 1 }) }));
}

function SharePopup({ view }) {
  const [shape, setShape] = useState("story");
  const [cover, setCover] = useState("");  // its colour, once known
  const [color, setColor] = useState("");  // none is drawn until then
  const [picture, setPicture] = useState(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    coverColor(view.albums).catch(() => null).then((found) => {
      setCover(found || "");
      setColor(found || SHARE_COLORS[0]);
    });
  }, []);
  useEffect(() => {
    if (!color) return;
    let wanted = true;
    setSaid("");
    Ampify.picture.draw(poster(view, shape, color)).then((drawn) => wanted && setPicture(drawn), (error) => {
      Ampify.log("picture not drawn: " + error.message);
      if (wanted) setSaid(t("shareFailed"));
    });
    return () => (wanted = false);
  }, [shape, color]);
  const say = (done, text) => setSaid(done ? text : t("shareFailed"));
  const file = `listening-${isYear(view.period) ? view.period : { week: "7-days", month: "4-weeks", all: "all-time" }[view.period]}-${shape}.png`;
  const look = { width: 236, ratio: SHARE_WIDTH / SHAPES[shape].height, cornerRadius: 8 };
  return h("row", { gap: 24 },
    picture ? h("image", { src: picture.src, label: shareTitle(view.period), fit: "cover", ...look }) : h("stack", { background: FAINT, ...look }),
    h("stack", { gap: 16, width: 236, valign: "start" },
      h(Tabs, { value: shape, options: Object.keys(SHAPES).map((value) => ({ value, label: t(value) })), onChange: setShape }),
      h("grid", { columns: 6, gap: 4 }, ...[cover, ...SHARE_COLORS].filter(Boolean).map((value, index) => h(Swatch, { key: value, color: value, index, chosen: value === color, onClick: () => setColor(value) }))),
      h(Button, { label: t("copy"), variant: "primary", disabled: !picture, onClick: () => say(picture.copy(), t("copied")) }),
      h(Button, { label: t("save"), disabled: !picture, onClick: () => say(picture.save(file), t("saved")) }),
      h(Text, { variant: "caption", wrap: true }, said)));
}

function openShare(view) {
  Ampify.ReactDOM.unmountComponentAtNode("popup:" + SHARE_POPUP);  // of the last time: a new view starts afresh
  Ampify.ReactDOM.render(h(SharePopup, { view }), "popup:" + SHARE_POPUP);
}

// --- The page of one artist, song or album ---------------------------------------------------------------------------

// A song has a page of its own: the arrow goes back one path at a time, here to the artist or album it was opened from.
const ITEM_PAGE = "/listening-stats/item";
const SONG_PAGE = "/listening-stats/song";
const ITUNES = "https://itunes.apple.com/";
const APPLE_MUSIC = "https://music.apple.com/";
const COVER_SIDE = 200;
const details = {};  // by page, the { kind, name, artist } it shows
let lastPeriod = "all";  // the list's period, kept when the arrow brings it back

function openDetail(target) {
  const page = target.kind === "song" ? SONG_PAGE : ITEM_PAGE;
  details[page] = target;
  Ampify.ui.navigate(page);
}

// The store of the interface's language: the US one found other artists, and no song, for a French rapper.
const STOREFRONTS = { fr: "fr", de: "de", es: "es", pt: "br", ru: "ru", ja: "jp", zh: "cn", it: "it", ko: "kr" };
const storefront = () => Ampify.storefront || STOREFRONTS[Ampify.i18n.language] || "us";

// The iTunes search's hits, [] when the network or the reply fails.
async function search(words, entity) {
  const reply = await Ampify.http.get(ITUNES + "search?term=" + encodeURIComponent(words) + "&entity=" + entity + "&limit=25&country=" + storefront());
  if (reply.status !== 200) return [];
  try {
    return JSON.parse(reply.text).results || [];
  } catch {
    return [];
  }
}

// Lower case, without accents, punctuation or a "(feat. ...)": "Beyoncé - Halo (feat. X)" ~ "beyonce halo".
const plain = (text) => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/[([][^)\]]*\b(feat|ft|with|avec)\b[^)\]]*[)\]]/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// A name made only of signs ("÷", "!!!") has nothing left once plain: it then has to match as written.
const same = (a, b) => {
  const left = plain(a);
  if (left !== "") return left === plain(b);
  const raw = String(a || "").trim();
  return raw !== "" && raw === String(b || "").trim();
};
// same(), for one name against many that repeat.
const sameAs = (name) => remembered((text) => same(text, name));
// One of the artists credited: "A & B" or "A, B" plays as A, and B's own songs too.
const credits = (credited, artist) => same(credited, artist) ||
  String(credited || "").split(/\s*(?:&|,|\band\b|\bet\b|\bx\b)\s*/i).some((name) => same(name, artist));
const largeCover = (hit) => (hit.artworkUrl100 ? hit.artworkUrl100.replace(/\d+x\d+bb/, `${PICTURE_SIZE}x${PICTURE_SIZE}bb`) : "");
const appleLink = (url) => (String(url || "").startsWith(APPLE_MUSIC) ? url : "");

// The hit that is this very album or song, never merely the first answer: "Capuche" by its artist, not a song of the
// same name by someone else.
function matchOf(target, hits) {
  const name = (hit) => (target.kind === "album" ? hit.collectionName : hit.trackName);
  return hits.find((hit) => same(name(hit), target.name) && (!target.artist || credits(hit.artistName, target.artist)));
}

const inCatalog = async (target) => pictureOf(target) ||
  Ampify.music.find({ kind: target.kind, name: target.name, artist: target.artist || "" }, { size: PICTURE_SIZE });

// The same as findOnAppleMusic, from the catalog alone: it knows an artist's picture, and albums the iTunes search never
// gives, however famous ("Currents", "Trilogy"). The list's own picture is known already.
async function findInCatalog(target) {
  const found = await inCatalog(target);
  if (!found) return null;
  const url = appleLink(found.url);
  if (target.kind === "artist") return { cover: found.artwork, song: "", album: "", artist: url };
  const artist = url && target.artist ? await inCatalog({ kind: "artist", name: target.artist }).catch(() => null) : null;
  return { cover: found.artwork, song: target.kind === "song" ? url : "", album: url.split("?")[0], artist: appleLink(artist && artist.url) };
}

// Its artwork and its Apple Music pages (the song's, its album's and its artist's), null when nothing matches or the
// network fails.
async function findOnAppleMusic(target) {
  if (target.kind === "artist") return findInCatalog(target);
  const words = [target.name, target.artist].filter(Boolean).join(" ");
  const hit = matchOf(target, await search(words, target.kind).catch(() => []));
  return hit ? { cover: largeCover(hit), song: appleLink(hit.trackViewUrl), album: appleLink(hit.collectionViewUrl),
                 artist: appleLink(hit.artistViewUrl || hit.artistLinkUrl) } : findInCatalog(target);
}

// The songs of the period that belong to the target, the most played first.
function songsOf(target, songs) {
  const [wanted, field] = target.kind === "song" ? [target.artist, "artist"] : [target.name, target.kind];
  const isWanted = sameAs(wanted);
  const mine = songs.filter((song) => isWanted(song[field]) && (target.kind !== "song" || same(song.title, target.name)));
  return mine.sort((a, b) => b.plays - a.plays || b.ms - a.ms);
}

// The library's entry of a song: its year, genre and length, which this device's counts do not keep.
function libraryEntry(target) {
  const byArtist = sameAs(target.artist);
  return (library || []).find((song) => byArtist(song.artist) && same(song.title, target.name));
}

const clock = (ms) => (ms > 0 ? Math.floor(ms / 60000) + ":" + String(Math.floor(ms / 1000) % 60).padStart(2, "0") : "");

// First and last listen: Ampify's own record, then Apple's last play and the day the song joined the library.
function datesOf(mine, entry) {
  const firsts = mine.map((song) => song.first || 0).filter(Boolean);
  const lasts = mine.map((song) => song.last || 0).concat(entry ? [entry.last] : []).filter(Boolean);
  const first = firsts.length ? Math.min(...firsts) : 0;
  return { first, added: !first && entry ? entry.added : 0, last: lasts.length ? Math.max(...lasts) : 0 };
}

function Action({ label, url, primary }) {
  return h(Button, { label, variant: primary ? "primary" : "secondary", disabled: !url, onClick: () => Ampify.http.open(url) });
}

function Header({ target, found, entry, mine }) {
  const details = target.kind === "song"
    ? [entry && entry.album || (mine[0] && mine[0].album), entry && entry.year ? String(entry.year) : "",
       entry && entry.genre, clock(entry && entry.durationMs)]
    : [target.artist];
  const line = short(details.filter(Boolean).join(" · "));
  const isMissing = found === null || (found && !found.song && !found.album && !found.artist);  // or a file of one's own
  const look = { width: COVER_SIDE, height: COVER_SIDE, cornerRadius: target.kind === "artist" ? COVER_SIDE / 2 : 10 };
  return h("row", { gap: 24 },
    found && found.cover ? h("image", { src: found.cover, label: short(target.name), fit: "cover", ...look }) : h("stack", { background: FAINT, ...look }),
    h("stack", { gap: 8, grow: true, valign: "center" },
      h(Text, { variant: "caption" }, t("kind." + target.kind)),
      h(Text, { variant: "title", maxLines: 2 }, short(target.name)),
      target.kind === "song" ? h(Text, { size: 16, weight: 600, maxLines: 1 }, short(target.artist)) : null,
      line ? h(Text, { variant: "caption", maxLines: 1 }, line) : null,
      h("row", { gap: 8 },
        target.kind === "song" ? h(Action, { label: t("listen"), url: found && found.song, primary: true }) : null,
        target.kind !== "artist" ? h(Action, { label: t("openAlbum"), url: found && found.album, primary: target.kind === "album" }) : null,
        h(Action, { label: t("openArtist"), url: found && found.artist, primary: target.kind === "artist" }),
        h("stack", { grow: true })),  // the buttons stay together on the left
      isMissing ? h(Text, { variant: "caption" }, t("notFound")) : null));
}

const Figure = ({ value, label }) => h("stack", { gap: 0 },
  h(Text, { size: 28, weight: 700, wrap: false }, value), h(Text, { variant: "caption" }, label));

function DetailPage({ page }) {
  const target = details[page];
  const [found, setFound] = useState(undefined);  // undefined while it is searched
  const [, setStamp] = useState(0);
  useEffect(() => {
    if (!target) return;
    findOnAppleMusic(target).then(setFound, () => setFound(null));
    readLibrary(() => setStamp(Date.now()));
  }, []);
  if (!target) return h(Text, null, t("empty"));

  const mine = songsOf(target, summaryOf(lastPeriod).songs);
  const entry = target.kind === "song" ? libraryEntry(target) : null;
  const dates = datesOf(mine, entry);
  const firstDay = dates.first || dates.added;
  const played = mine.filter((song) => song.plays > 0);
  return h("stack", { gap: 28, padding: "0,8,24,0" },
    h(Header, { target, found, entry, mine }),
    h("stack", { gap: 10 },
      h(Text, { variant: "caption" }, periodLabel(lastPeriod)),
      h("row", { gap: 40 },
        h(Figure, { value: total(sumOf(mine, "ms")), label: t("time") }),
        h(Figure, { value: number(sumOf(mine, "plays")), label: t("plays") }),
        target.kind === "song" ? null : h(Figure, { value: number(played.length), label: t("songs") }),
        firstDay ? h(Figure, { value: Ampify.i18n.date(firstDay), label: t(dates.first ? "firstPlay" : "added") }) : null,
        dates.last ? h(Figure, { value: Ampify.i18n.date(dates.last), label: t("lastPlay") }) : null)),
    target.kind === "song" ? null
      : h(Titled, { title: t("topSongs") }, h("stack", { gap: 0 }, ...played.slice(0, DETAIL_SONGS).map((song, index) => h(Line, {
          key: short(song.title + song.artist), rank: index + 1, order: index, target: songTarget(song), name: song.title,
          note: target.kind === "album" ? "" : song.album, detail: playCount(song.plays) })))));
}
for (const page of [ITEM_PAGE, SONG_PAGE]) Ampify.ReactDOM.render(h(DetailPage, { page }), { page });

function Period({ view }) {
  const { period } = view;
  const [, setStamp] = useState(0);
  useEffect(() => {
    unanswered = new Set();
    onPictures = () => setStamp(Date.now());
    return () => (onPictures = null);
  }, []);
  useEffect(() => askPictures([...view.albums, ...view.artists, ...view.songs.map(coverTarget)]), [view]);
  if (view.plays === 0) return h(Text, { size: 15, wrap: true }, t(period === "all" && libraryFailed ? "libraryError" : "empty"));
  return h(Fragment, null,
    h(Headline, { view }), h(Wall, { view }), h(Lists, { view }), h(When, { view }),
    h(Text, { variant: "caption", wrap: true }, t(period !== "all" ? "deviceNote" : libraryFailed ? "libraryError" : "libraryNote")));
}

function StatsPage() {
  const [period, setPeriodState] = useState(lastPeriod);
  const setPeriod = (value) => {
    lastPeriod = value;
    setPeriodState(value);
  };
  const [, setStamp] = useState(0);
  useEffect(() => {
    readLibrary(() => setStamp(Date.now()));
    const timer = setInterval(() => setStamp(Date.now()), 30000);  // the counts grow while the page is open
    return () => clearInterval(timer);
  }, []);
  const reading = period === "all" && library === null;
  const view = useMemo(() => viewOf(period), [period, revision]);
  // The page's header already shows the app's name: the view starts with the period.
  return h("stack", { gap: 28, padding: "0,8,32,0" },
    h("row", null,
      h("stack", { grow: true }, h(Tabs, { value: period, options: periods().map((value) => ({ value, label: periodLabel(value) })), onChange: setPeriod })),
      h(Button, { label: t("share"), disabled: reading || view.plays === 0, onClick: () => openShare(view) })),
    reading ? h(Text, { variant: "caption" }, t("reading")) : h(Period, { view }));
}

const timer = setInterval(tick, TICK_MS);
Ampify.onStop(() => {
  clearInterval(timer);
  save();
});

// The app's "/listening-stats" page, and its entry at the bottom of the sidebar: four rounded bars of a chart, in
// the text colour (icons take paths only).
globalThis.render = () => h(StatsPage);
const STATS_ICON = '<svg viewBox="0 0 24 24"><path d="' +
  "M2.25 14.5a1.5 1.5 0 0 1 3 0v4a1.5 1.5 0 0 1-3 0z" +
  "M7.75 8.5a1.5 1.5 0 0 1 3 0v10a1.5 1.5 0 0 1-3 0z" +
  "M13.25 11.5a1.5 1.5 0 0 1 3 0v7a1.5 1.5 0 0 1-3 0z" +
  "M18.75 5.5a1.5 1.5 0 0 1 3 0v13a1.5 1.5 0 0 1-3 0z" +
  '"/></svg>';
Ampify.ui.sidebar.addItem({ label: t("title"), icon: STATS_ICON, onClick: () => Ampify.ui.navigate("/listening-stats") });
