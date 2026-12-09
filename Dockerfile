FROM php:8.2-apache

RUN docker-php-ext-install pdo pdo_mysql

COPY . /var/www/html/

RUN echo '<Directory /var/www/html/xampp>\n\
    DirectoryIndex index.php\n\
    SetEnv REMOTE_USER cryo-1\n\
</Directory>' > /etc/apache2/conf-enabled/cryo.conf
