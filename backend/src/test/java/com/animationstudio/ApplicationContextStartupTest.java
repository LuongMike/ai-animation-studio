package com.animationstudio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class ApplicationContextStartupTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Test
    void contextLoadsWithPhase0Beans() {
        assertThat(applicationContext).isNotNull();
        assertThat(applicationContext.getBean(AnimationStudioApplication.class)).isNotNull();
    }

    @Test
    void h2TestMigrationIsOnClasspath() {
        assertThat(new ClassPathResource("db/migration-h2/V1__phase0_foundation.sql").exists()).isTrue();
    }
}
