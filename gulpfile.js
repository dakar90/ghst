import gulp from 'gulp';
import * as dartSass from 'sass';
import gulpSass from 'gulp-sass';
import fileInclude from 'gulp-file-include';
import autoPrefixer from 'gulp-autoprefixer';
import cleanCss from 'gulp-clean-css';
import concat from 'gulp-concat';
import uglify from 'gulp-uglify-es';
import browserSync from 'browser-sync';
import { deleteAsync } from 'del';
import ttf2woff from 'gulp-ttf2woff';
import ttf2woff2 from 'gulp-ttf2woff2';

const { src, dest, watch, parallel, series } = gulp;
const scss = gulpSass(dartSass);
const bs = browserSync.create(); // Создаем экземпляр BrowserSync

// Пути
const paths = {
    html: {
        src: 'src/*.html',
        dest: 'dist/',
        watch: ['src/*.html', 'src/blocks/**/*.html'] // Следим и за корнем, и за блоками
    },
    styles: {
        src: 'src/scss/style.scss', // Только главный файл, он импортирует остальные
        dest: 'dist/css/',
        watch: ['src/scss/**/*.scss', 'src/blocks/**/*.scss']
    },
    scripts: {
        src: 'src/js/**/*.js',
        dest: 'dist/js/',
        watch: 'src/js/**/*.js'
    },
    fonts: {
        src: 'src/fonts/*.ttf',
        dest: 'dist/fonts/'
    },
    images: {
        src: 'src/img/**/*',
        dest: 'dist/img/'
    }
}

// 1. Очистка папки dist перед сборкой
async function clean() {
    return await deleteAsync(['dist']);
}

// 2. Обработка HTML (сборка блоков)
function html() {
    return src(paths.html.src)
        .pipe(fileInclude({
            prefix: '@@',
            basepath: '@file'
        }))
        .pipe(dest(paths.html.dest))
        .pipe(bs.stream());
}

// 3. Обработка стилей (SASS -> CSS)
function styles() {
    return src(paths.styles.src, { sourcemaps: true })
        .pipe(scss().on('error', scss.logError)) // Компиляция
        .pipe(autoPrefixer({ overrideBrowserslist: ['last 10 versions'] })) // Вендорные префиксы
        .pipe(cleanCss()) // Минификация
        .pipe(concat('style.min.css')) // Переименование
        .pipe(dest(paths.styles.dest, { sourcemaps: '.' }))
        .pipe(bs.stream()); // Обновление браузера
}

// 4. Обработка скриптов
function scripts() {
    return src(paths.scripts.src)
        .pipe(concat('main.min.js')) // Объединяем все файлы в один
        .pipe(uglify.default()) // Сжимаем
        .pipe(dest(paths.scripts.dest))
        .pipe(bs.stream());
}

// 5. Обработка шрифтов
function fonts() {
    return src(paths.fonts.src, { 
        encoding: false, // ВАЖНО: Отключаем обработку кодировки
        removeBOM: false 
    })
        .pipe(ttf2woff2()) // Делаем woff2
        .pipe(dest(paths.fonts.dest)) // Сохраняем woff2
        .pipe(src(paths.fonts.src, { encoding: false, removeBOM: false })) // Заново берем исходники для woff
        .pipe(ttf2woff()) // Делаем woff
        .pipe(dest(paths.fonts.dest)); // Сохраняем woff
}

// 6. Перенос картинок (можно добавить сжатие, если нужно)
function images() {
    return src(paths.images.src)
        .pipe(dest(paths.images.dest));
}

// 7. Локальный сервер и слежение за файлами
function monitoring() {
    bs.init({
        server: {
            baseDir: "dist/"
        },
        notify: false // Отключаем уведомление всплывающее в браузере
    });

    watch(paths.html.watch, html);
    watch(paths.styles.watch, styles);
    watch(paths.scripts.watch, scripts);
    watch(paths.images.src, images);
}

// Сценарии выполнения
// 'build' - для продакшена (очистить и собрать)
export const build = series(clean, parallel(html, styles, scripts, fonts, images));
// 'default' - для разработки (собрать и запустить слежение)
export default series(build, monitoring);