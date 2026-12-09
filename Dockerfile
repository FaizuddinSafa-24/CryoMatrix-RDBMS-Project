FROM php:8.2-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends apache2-utils \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo pdo_mysql

COPY . /var/www/html/
COPY docker-entrypoint.sh /usr/local/bin/cryo-entrypoint
RUN chmod +x /usr/local/bin/cryo-entrypoint

RUN echo '<Directory /var/www/html/xampp>\n\
    DirectoryIndex index.php\n\
    SetEnv REMOTE_USER cryo-1\n\
    <Files "sql.php">\n\
        AuthType Basic\n\
        AuthName "CryoMatrix SQL workbench"\n\
        AuthBasicProvider file\n\
        AuthUserFile /run/apache2/cryomatrix-sql-users\n\
        Require valid-user\n\
    </Files>\n\
</Directory>' > /etc/apache2/conf-enabled/cryo.conf

ENV CRYO_ENGINE_LABEL="MySQL · Railway"

ENTRYPOINT ["/usr/local/bin/cryo-entrypoint"]
CMD ["apache2-foreground"]
