# GPIO LED component
idf_component_register(SRCS
    "src/gpio_led.c"
    INCLUDE_DIRS
    "include"
    PRIV_REQUIRES driver)